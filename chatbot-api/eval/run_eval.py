"""RAG evaluation: retrieval hit-rate@k (always) + LLM-judged faithfulness (when an API key is set).

Logs params/metrics to MLflow and writes ../metrics.json for the portfolio's quality panel.
Exits non-zero when hit-rate falls below --min-hit-rate (used as a CI deploy gate).

    python -m eval.run_eval                 # retrieval only if no ANTHROPIC_API_KEY
    python -m eval.run_eval --judge         # + answer generation and faithfulness
"""

from __future__ import annotations

import argparse
import asyncio
import json
import math
import os
import re
import statistics
import subprocess
import sys
import time
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app.config import get_settings  # noqa: E402
from app.llm import (  # noqa: E402
    API_ERRORS,
    RATE_LIMIT_ERRORS,
    active_model,
    build_context,
    has_llm_key,
    make_answerer,
    resolve_provider,
)
from app.rag import FastEmbedder, VectorIndex, load_chunks  # noqa: E402

JUDGE_PROMPT = """You grade a RAG assistant. Given the CONTEXT and the ANSWER, decide whether every \
factual claim in the ANSWER is supported by the CONTEXT. Saying the information is unavailable counts \
as supported. Reply with a score from 1 to 5, where 1 is completely unfaithful and 5 is completely \
faithful. Reply with the score only, as a single number: 1, 2, 3, 4, or 5."""
PASS_SCORE = 4  # an answer scoring >= PASS_SCORE counts as faithful


def judge_model(settings) -> str:
    """JUDGE_MODEL if set; else Claude Haiku (Anthropic) or Groq's gpt-oss-20b.

    Groq's free tier allows 100 requests/day *per model*: judging with a different model than the one
    answering keeps the live chatbot's daily quota for visitors (one eval = 31 answers + 31 judge calls).
    """
    default = "claude-haiku-5-5" if resolve_provider(settings) == "anthropic" else "openai/gpt-oss-20b"
    return os.getenv("JUDGE_MODEL", default)


async def judge(answerer, model: str, context: str, answer: str) -> int:
    """Return the judge's 1-5 faithfulness score (1 if the reply has no valid score)."""
    user = f"CONTEXT:\n{context}\n\nANSWER:\n{answer}"
    text = await answerer.ask(JUDGE_PROMPT, user, model=model, max_tokens=512)
    m = re.search(r"\b[1-5]\b", text)
    if not m:
        print(f"WARN judge reply has no 1-5 score: {text!r}")
        return 1
    return int(m.group())


async def with_retry(make_call, tries: int = 6):
    """Await make_call(), waiting and retrying on rate limits (Groq free tier: 8000 tokens/min).

    Returns (result, ms of the successful attempt) so waiting does not inflate the latency metric.
    """
    for attempt in range(tries):
        t0 = time.perf_counter()
        try:
            return await make_call(), (time.perf_counter() - t0) * 1000
        except RATE_LIMIT_ERRORS:
            if attempt == tries - 1:
                raise
            wait = 10 * (attempt + 1)
            print(f"rate limited, retrying in {wait}s")
            await asyncio.sleep(wait)
    raise AssertionError("unreachable")


def git_commit() -> str:
    try:
        return subprocess.check_output(["git", "rev-parse", "HEAD"], text=True, cwd=ROOT).strip()
    except Exception:
        return os.getenv("GITHUB_SHA", "local")


JUDGED_KEYS = ("faithfulness", "faithfulness_score_mean", "p95_latency_ms")


def carry_over(metrics: dict, path: Path) -> None:
    """Keep the last judged scores when this run could not judge (no key, rate limit, ...).

    Without this, a skipped judge overwrote metrics.json without faithfulness and the site
    showed an empty score. The carried values keep the date they were measured on.
    """
    try:
        prev = json.loads(path.read_text())
    except (OSError, ValueError):
        return
    kept = {k: prev[k] for k in JUDGED_KEYS if isinstance(prev.get(k), (int, float)) and math.isfinite(prev[k])}
    if not kept:
        return
    metrics.update(kept)
    metrics["faithfulness_evaluated_at"] = prev.get("faithfulness_evaluated_at") or prev.get("evaluated_at")
    print(f"faithfulness carried over from {metrics['faithfulness_evaluated_at']}")


async def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--judge", action="store_true", help="generate answers and grade faithfulness")
    ap.add_argument("--min-hit-rate", type=float, default=0.8)
    ap.add_argument("--out", type=Path, default=ROOT.parent / "metrics.json")
    args = ap.parse_args()

    s = get_settings()
    qs = [json.loads(line) for line in (ROOT / "eval" / "questions.jsonl").read_text().splitlines() if line.strip()]
    index = VectorIndex(
        load_chunks(s.knowledge_dir),
        FastEmbedder(s.embedding_model, s.embedding_cache_dir, s.embedding_model_dir),
        persist_dir=s.chroma_dir,
        collection=s.chroma_collection,
    )

    hits_ok, top_scores, rows = 0, [], []
    for item in qs:
        hits = index.search(item["q"], k=s.top_k, min_score=s.min_score)
        ids = [h.chunk.id for h in hits]
        ok = any(e in ids for e in item["expect"])
        hits_ok += ok
        top_scores.append(hits[0].score if hits else 0.0)
        rows.append({"q": item["q"], "retrieved": ids, "hit": ok, "hits": hits})
        print(f"{'HIT ' if ok else 'MISS'} {item['q']}  ->  {ids[:2]}")

    metrics = {
        "hit_rate": hits_ok / len(qs),
        "mean_top_score": statistics.fmean(top_scores),
        "n_questions": len(qs),
    }

    do_judge = args.judge and has_llm_key(s)
    jmodel = judge_model(s)
    if do_judge:
        answerer = make_answerer(s, fallbacks=False)  # measure the main model; keep backups for visitors
        scores, latencies = [], []
        try:
            for r in rows:
                if r["hits"]:
                    answer, ms = await with_retry(lambda r=r: answerer.complete(r["q"], r["hits"]))
                else:
                    answer, ms = "I don't have that information.", 0.0
                latencies.append(ms)
                ctx = build_context(r["hits"])
                score, _ = await with_retry(lambda ctx=ctx, answer=answer: judge(answerer, jmodel, ctx, answer))
                scores.append(score)
                ok = score >= PASS_SCORE
                r["answer"], r["faithfulness_score"], r["faithful"] = answer, score, ok
                print(f"{'FAITHFUL' if ok else 'UNFAITHFUL'} {score}/5 {r['q']}")
        except API_ERRORS as e:
            # e.g. no credits / rate limit: keep the retrieval gate and metrics, just skip faithfulness.
            # "::warning::" makes it an annotation on the GitHub Actions run summary page.
            prefix = "::warning::" if os.getenv("GITHUB_ACTIONS") else "WARN "
            print(f"{prefix}faithfulness judge skipped ({type(e).__name__}): {getattr(e, 'message', e)}")
            do_judge = False
        else:
            # Share of answers scoring >= PASS_SCORE (0-1, shown as % on the portfolio) + mean 1-5 score.
            metrics["faithfulness"] = sum(x >= PASS_SCORE for x in scores) / len(scores)
            metrics["faithfulness_score_mean"] = statistics.fmean(scores)
            metrics["p95_latency_ms"] = sorted(latencies)[int(0.95 * (len(latencies) - 1))]
            metrics["faithfulness_evaluated_at"] = datetime.now(UTC).isoformat()

    if "faithfulness" not in metrics:
        carry_over(metrics, args.out)

    print(json.dumps(metrics, indent=2))

    try:
        import mlflow

        mlflow.set_tracking_uri(os.getenv("MLFLOW_TRACKING_URI", f"sqlite:///{(ROOT / 'mlflow.db').as_posix()}"))
        mlflow.set_experiment("portfolio-rag")
        with mlflow.start_run(run_name=f"eval-{git_commit()[:7]}"):
            mlflow.log_params({
                "embedding_model": s.embedding_model, "llm": active_model(s), "provider": resolve_provider(s),
                "top_k": s.top_k, "min_score": s.min_score, "judge_model": jmodel if do_judge else "none",
                "n_chunks": len(index.chunks),
            })
            numeric = {k: float(v) for k, v in metrics.items() if type(v) in (int, float)}
            mlflow.log_metrics(numeric)
            mlflow.log_dict([{k: v for k, v in r.items() if k != "hits"} for r in rows], "eval_results.json")
    except ImportError:
        print("mlflow not installed; skipping tracking")

    args.out.write_text(json.dumps({
        **metrics, "evaluated_at": datetime.now(UTC).isoformat(), "commit": git_commit(),
    }, indent=2))
    print(f"wrote {args.out}")

    if metrics["hit_rate"] < args.min_hit_rate:
        print(f"FAIL: hit_rate {metrics['hit_rate']:.2f} < {args.min_hit_rate}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
