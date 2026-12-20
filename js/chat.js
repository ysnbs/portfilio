// Chat widget: streams answers from the FastAPI RAG backend over SSE.
// When no backend is reachable it falls back to a small local retriever over data.js.
(function () {
  const D = () => window.PORTFOLIO;
  let panel, log, form, input, statusEl, launcher, sendBtn;
  let online = null;   // null = unknown, true/false after health check
  let busy = false;
  const history = [];

  function apiBase() { return (D().chatApi || "").replace(/\/$/, ""); }

  // The API sleeps when idle (serverless cold start: loads the embedding model and builds the index),
  // so the first request can take 10-20 s. One shared wake-up request starts on page load; the chat
  // waits on it instead of giving up early, and retries once before falling back to local answers.
  let waking = null;
  function checkHealth() {
    if (!apiBase()) { setStatus(false); return Promise.resolve(); }
    if (waking) return waking;
    const ping = () => fetch(apiBase() + "/health", { signal: AbortSignal.timeout(25000) }).then((r) => r.ok, () => false);
    if (online !== true) setWaking();
    waking = ping()
      .then((ok) => ok || ping())
      .then((ok) => { setStatus(ok); waking = null; });
    return waking;
  }

  function setWaking() {
    statusEl.classList.remove("is-online", "is-offline");
    statusEl.classList.add("is-waking");
    statusEl.lastElementChild.textContent = "Waking up the assistant… (first load takes a few seconds)";
  }

  function setStatus(ok) {
    online = ok;
    statusEl.classList.remove("is-waking");
    statusEl.classList.toggle("is-online", ok);
    statusEl.classList.toggle("is-offline", !ok);
    statusEl.lastElementChild.textContent = ok
      ? "Online · RAG over my portfolio · Groq"
      : "Offline mode · answering from local data";
  }

  function open() {
    panel.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    if (window.gsap && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.fromTo(panel, { opacity: 0, scale: 0.92, y: 16 }, { opacity: 1, scale: 1, y: 0, duration: 0.45, ease: "expo.out" });
    }
    if (!log.children.length) {
      addMsg("bot", `Hi! I'm Yassine's assistant. I answer from his projects, certifications and experience, and I'll show you the sources I used. What would you like to know?`);
    }
    if (online !== true) checkHealth();   // offline earlier? the API may be awake now
    setTimeout(() => input.focus(), 50);
  }

  function close() {
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus();
  }

  function addMsg(role, text) {
    const el = document.createElement("div");
    el.className = "msg " + role;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function addSources(el, sources) {
    if (!sources || !sources.length) return;
    const box = document.createElement("div");
    box.className = "sources";
    box.setAttribute("aria-label", "Sources used");
    sources.forEach((s) => {
      const chip = document.createElement("span");
      chip.textContent = s.score != null ? `${s.title} · ${(+s.score).toFixed(2)}` : s.title;
      box.appendChild(chip);
    });
    el.appendChild(box);
  }

  function typing() {
    const el = addMsg("bot", "");
    el.innerHTML = '<span class="typing" aria-label="Assistant is typing"><i></i><i></i><i></i></span>';
    return el;
  }

  async function ask(q) {
    q = q.trim();
    if (!q || busy) return;
    busy = true; sendBtn.disabled = true;
    addMsg("user", q);
    input.value = "";
    const bubble = typing();
    window.Buddy && Buddy.talk(true);
    try {
      if (online === null || waking) await checkHealth();
      if (online) await streamRemote(q, bubble);
      else answerLocal(q, bubble);
    } catch (err) {
      console.warn("Chat error, using local fallback:", err);
      // The server answered but could not (e.g. AI quota busy): it is still online, so only a
      // network failure switches the status to offline.
      if (!err.fromServer) setStatus(false);
      answerLocal(q, bubble);
    } finally {
      busy = false; sendBtn.disabled = false;
      window.Buddy && Buddy.talk(false);
      log.scrollTop = log.scrollHeight;
    }
  }

  async function streamRemote(q, bubble) {
    const res = await fetch(apiBase() + "/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify({ message: q, history: history.slice(-6) })
    });
    if (res.status === 429) { bubble.textContent = "You're asking faster than I can think. Try again in a minute."; bubble.classList.add("error"); return; }
    if (!res.ok || !res.body) throw new Error("HTTP " + res.status);

    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "", text = "", sources = [], started = false;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf("\n\n")) !== -1) {
        const raw = buf.slice(0, idx); buf = buf.slice(idx + 2);
        let ev = "message", data = "";
        raw.split("\n").forEach((line) => {
          if (line.startsWith("event:")) ev = line.slice(6).trim();
          else if (line.startsWith("data:")) data += line.slice(5).replace(/^ /, "");
        });
        if (ev === "sources") sources = JSON.parse(data);
        else if (ev === "token") {
          if (!started) { bubble.textContent = ""; started = true; }
          text += JSON.parse(data);
          bubble.textContent = text;
          log.scrollTop = log.scrollHeight;
        } else if (ev === "error") {
          throw Object.assign(new Error(JSON.parse(data)), { fromServer: true });
        }
      }
    }
    if (!started) bubble.textContent = "I couldn't produce an answer. Please try again.";
    addSources(bubble, sources);
    history.push({ role: "user", content: q }, { role: "assistant", content: text });
  }

  // ---- Local fallback: a tiny keyword retriever over data.js ----
  function localDocs() {
    const p = D();
    const docs = [];
    docs.push({ title: "About", text: p.bio.join(" ") + " " + p.headline });
    p.pillars.forEach((x) => docs.push({ title: x.title, text: `${x.claim} Evidence: ${x.evidence.join("; ")}. Tools: ${x.tools.join(", ")}.` }));
    p.projects.forEach((x) => docs.push({ title: x.name, text: `${x.name}: ${x.summary} Stack: ${x.tags.join(", ")}.` }));
    p.contributions.forEach((x) => docs.push({ title: x.name, text: `${x.name} (${x.context}): ${x.summary}` }));
    const certs = p.certifications.map((c) => `${c.title} (${c.issuer}${c.status === "progress" ? ", in progress" : ""})`);
    docs.push({ title: "Certifications", text: "Certifications: " + certs.join("; ") + ". NVIDIA nvidia DLI certificate" });
    p.skills.forEach((s) => docs.push({ title: "Skills · " + s.group, text: `${s.group}: ${s.items.join(", ")}.` }));
    const contact = [p.links.email && "email " + p.links.email, "LinkedIn " + p.links.linkedin, "GitHub " + p.links.github, p.links.upwork && "Upwork " + p.links.upwork].filter(Boolean);
    docs.push({ title: "Contact", text: `Hire, contact, freelance, work together: reach Yassine via ${contact.join(", ")}.` });
    return docs;
  }
  const tok = (s) => s.toLowerCase().normalize("NFD").replace(/[^\w\s-]/g, " ").split(/\s+/).filter((w) => w.length > 2);
  const STOP = new Set(["what", "which", "does", "the", "his", "him", "has", "are", "and", "how", "can", "you", "about", "tell", "with", "for", "have", "yassine", "this"]);

  function answerLocal(q, bubble) {
    const qt = tok(q).filter((w) => !STOP.has(w));
    const scored = localDocs().map((d) => {
      const dt = tok(d.title + " " + d.text);
      let s = 0;
      qt.forEach((w) => { if (dt.some((x) => x.startsWith(w) || w.startsWith(x))) s += 1; });
      return { ...d, score: qt.length ? s / qt.length : 0 };
    }).sort((a, b) => b.score - a.score);
    const top = scored.filter((d) => d.score > 0).slice(0, 2);
    if (!top.length) {
      bubble.textContent = "I couldn't find that in Yassine's portfolio. Try asking about his Gen AI, MLOps or Azure work, his projects, or how to contact him.";
      return;
    }
    bubble.textContent = top.map((d) => d.text).join("\n\n");
    addSources(bubble, top.map((d) => ({ title: d.title, score: d.score })));
  }

  document.addEventListener("DOMContentLoaded", () => {
    panel = document.getElementById("chat-panel");
    log = document.getElementById("chat-log");
    form = document.getElementById("chat-form");
    input = document.getElementById("chat-input");
    statusEl = document.getElementById("chat-status");
    launcher = document.getElementById("chat-launcher");
    sendBtn = form.querySelector(".chat-send");

    launcher.addEventListener("click", open);
    document.getElementById("chat-close").addEventListener("click", close);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) close(); });
    document.querySelectorAll("[data-open-chat]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); open(); }));
    form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); });
    document.getElementById("chat-suggest").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (b) { open(); ask(b.textContent); }
    });

    // Wake the API as soon as the page is idle, so it is usually ready before the chat is opened.
    const warm = () => checkHealth();
    "requestIdleCallback" in window ? requestIdleCallback(warm, { timeout: 2000 }) : setTimeout(warm, 800);
  });

  window.Chat = { open, close, ask };
})();
