(function () {
  document.documentElement.classList.add("js");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const ICON = {
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ext: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3H3v10h10v-3M9 3h4v4M13 3L7 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.7 5.38-5.27 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>',
    upwork: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.56 13.5a2.8 2.8 0 0 1-2.13-.98l.2-1.53.01-.06c.2-1.11.83-2.98 1.92-2.98a2.78 2.78 0 0 1 0 5.55zm0-8.36c-2.33 0-4.12 1.5-4.85 3.99-1.13-1.68-1.98-3.7-2.48-5.4H8.72v6.52a2.3 2.3 0 0 1-4.6 0V3.73H1.6v6.52a4.82 4.82 0 0 0 9.64.02V9.18c.5 1.03 1.1 2.07 1.84 3l-1.56 7.33h2.6l1.13-5.32a5.72 5.72 0 0 0 3.3 1.04 5.3 5.3 0 0 0 0-10.6z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
  };
  const PILLAR_ICON = {
    ai: '<svg viewBox="0 0 44 44" class="pillar-icon" aria-hidden="true"><circle cx="10" cy="12" r="3.5" fill="currentColor"/><circle cx="10" cy="32" r="3.5" fill="currentColor"/><circle cx="34" cy="22" r="3.5" fill="currentColor"/><circle cx="22" cy="8" r="3" fill="currentColor"/><circle cx="22" cy="22" r="3" fill="currentColor"/><circle cx="22" cy="36" r="3" fill="currentColor"/><path d="M10 12L22 8M10 12L22 22M10 12L22 36M10 32L22 8M10 32L22 22M10 32L22 36M22 8L34 22M22 22L34 22M22 36L34 22" stroke="currentColor" stroke-width="1.2" opacity=".55"/></svg>',
    genai: '<svg viewBox="0 0 44 44" class="pillar-icon" aria-hidden="true"><path d="M22 4l3.6 10.4L36 18l-10.4 3.6L22 32l-3.6-10.4L8 18l10.4-3.6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M34 30l1.5 4.5L40 36l-4.5 1.5L34 42l-1.5-4.5L28 36l4.5-1.5z" fill="currentColor"/></svg>',
    mlops: '<svg viewBox="0 0 44 44" class="pillar-icon" aria-hidden="true"><path d="M8 22a14 14 0 0 1 24-9.9M36 22a14 14 0 0 1-24 9.9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M32 5v7.5h-7.5M12 39v-7.5h7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22" cy="22" r="4" fill="currentColor"/></svg>',
    azure: '<svg viewBox="0 0 44 44" class="pillar-icon" aria-hidden="true"><path d="M13 32a7 7 0 0 1-.6-14A10 10 0 0 1 31.6 16 8 8 0 0 1 31 32z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 26h8M22 22v8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
  };

  // ---------------- Render ----------------
  function render() {
    const P = window.PORTFOLIO;
    document.querySelectorAll("[data-bind]").forEach((el) => { el.textContent = P[el.dataset.bind]; });
    document.querySelectorAll("[data-bind-src]").forEach((el) => { el.src = P[el.dataset.bindSrc]; });
    $("#year").textContent = new Date().getFullYear();

    // About
    $("#about-body").innerHTML = P.bio.map((p) => `<p class="reveal">${esc(p)}</p>`).join("");
    const doneCount = P.certifications.filter((c) => c.status === "done").length;
    const facts = [
      ["Based in", esc(P.location)],
      ["Studying", esc(P.school)],
      ["Certified", `${doneCount} completed certificates &amp; tracks`],
      ["Focus", "Gen AI · RAG · MLOps · Azure"],
      ["Code", `<a href="${P.links.github}" target="_blank" rel="noopener">github.com/ysnbs</a>`]
    ];
    $("#about-facts").innerHTML = facts.map(([k, v]) => `<div class="reveal"><dt>${k}</dt><dd>${v}</dd></div>`).join("");

    // Pillars
    $("#pillars").innerHTML = P.pillars.map((p) => {
      const n = P.certifications.filter((c) => c.pillar === p.id && c.status === "done").length;
      return `<article class="pillar" data-id="${p.id}" tabindex="0">
        ${PILLAR_ICON[p.id]}
        <h3>${esc(p.title)}</h3>
        <p class="pillar-claim">${esc(p.claim)}</p>
        <ul class="pillar-evidence">${p.evidence.map((e) => `<li>${ICON.check}<span>${esc(e)}</span></li>`).join("")}</ul>
        <p class="pillar-count" data-count="${n}">${n}<small>completed certifications</small></p>
        <div class="pillar-tools">${p.tools.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
      </article>`;
    }).join("");

    // Projects
    const art = `<pre class="project-art" aria-label="Example CI run output"><span class="dim">$ gh run view --log  # ci.yml</span>
<span class="ok">✓</span> ruff check            <span class="dim">0 issues</span>
<span class="ok">✓</span> pytest                <span class="dim">tests passed</span>
<span class="ok">✓</span> rag-eval              <span class="k">hit_rate@6</span>=<span class="v" data-metric="hit_rate">n/a</span>
                        <span class="k">faithfulness</span>=<span class="v" data-metric="faithfulness">n/a</span>
<span class="ok">✓</span> mlflow.log_metrics    <span class="dim">run logged</span>
<span class="ok">✓</span> vercel build          <span class="dim">python runtime</span>
<span class="ok">✓</span> azure-ready           <span class="dim">docker + bicep</span>
<span class="dim">deployed to</span> <span class="v">Vercel</span></pre>`;
    $("#projects-featured").innerHTML = P.projects.filter((p) => p.featured).map((p) => `
      <article class="project ${p.flagship ? "is-flagship" : ""} reveal">
        ${p.flagship ? art : ""}
        <h3 class="project-name">${esc(p.name)}</h3>
        ${p.flagship ? '<span class="flag">Live on this page</span>' : ""}
        <p class="project-summary">${esc(p.summary)}</p>
        <ul class="project-tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        <a class="project-link" href="${p.repo}" target="_blank" rel="noopener">View repository ${ICON.arrow}</a>
      </article>`).join("");
    $("#projects-more").innerHTML = P.projects.filter((p) => !p.featured).map((p) => `
      <li class="reveal"><a href="${p.repo}" target="_blank" rel="noopener">
        <span class="pm-name">${esc(p.name)}</span>
        <span class="pm-sum">${esc(p.summary)}</span>
        <span class="pm-tags">${p.tags.map(esc).join(" · ")}</span>
      </a></li>`).join("");

    // Contributions
    $("#contrib-list").innerHTML = P.contributions.map((c) => `
      <li class="contrib reveal">
        <div><h3>${esc(c.name)}</h3><p class="contrib-context">${esc(c.context)}</p></div>
        <div><p class="c-sum">${esc(c.summary)}</p><a href="${c.repo}" target="_blank" rel="noopener">Repository</a></div>
      </li>`).join("");

    // Certifications
    $("#cert-grid").innerHTML = P.certifications.map((c) => `
      <li class="cert ${c.status === "progress" ? "is-progress" : ""}" data-pillar="${c.pillar}">
        <div class="cert-top"><span class="cert-issuer">${esc(c.issuer)}</span><span class="cert-date">${esc(c.date)}</span></div>
        <h3>${esc(c.title)}</h3>
        ${c.detail ? `<p class="cert-detail">${esc(c.detail)}</p>` : ""}
        ${c.url ? `<span class="cert-actions"><a class="cert-link" href="${c.url}" target="_blank" rel="noopener">View credential ${ICON.ext}</a>${c.verify ? `<a class="cert-verify" href="${c.verify}" target="_blank" rel="noopener">Verify</a>` : ""}</span>`
          : c.status === "progress" ? `<span class="cert-pending">In progress</span>`
          : `<a class="cert-link" href="${P.links.linkedin.replace(/\/?$/, "/")}details/certifications/" target="_blank" rel="noopener">View on LinkedIn ${ICON.ext}</a>`}
      </li>`).join("");

    // Timeline
    $("#timeline").innerHTML = '<span class="tl-progress" aria-hidden="true"></span>' + P.timeline.map((t) => `
      <li><span class="tl-when">${esc(t.when)}</span><p class="tl-what">${esc(t.what)}</p><p class="tl-note">${esc(t.note)}</p></li>`).join("");

    // Skills
    $("#skill-groups").innerHTML = P.skills.map((g) => `
      <div class="skill-group reveal"><h3>${esc(g.group)}</h3><ul>${g.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("");

    // Contact
    const L = P.links;
    const contacts = [
      L.email && `<a class="btn btn-primary magnetic" href="mailto:${L.email}">${ICON.mail} Email me</a>`,
      `<a class="btn btn-ghost magnetic" href="${L.linkedin}" target="_blank" rel="noopener">${ICON.linkedin} LinkedIn</a>`,
      `<a class="btn btn-ghost magnetic" href="${L.github}" target="_blank" rel="noopener">${ICON.github} GitHub</a>`,
      L.upwork && `<a class="btn btn-ghost magnetic" href="${L.upwork}" target="_blank" rel="noopener">${ICON.upwork} Hire on Upwork</a>`,
      `<button class="btn btn-ghost magnetic" type="button" data-open-chat>${ICON.doc} Ask the assistant</button>`
    ].filter(Boolean);
    $("#contact-links").innerHTML = contacts.join("");
    $("#contact-links [data-open-chat]").addEventListener("click", () => window.Chat && Chat.open());
  }

  // ---------------- Metrics from CI ----------------
  async function loadMetrics() {
    try {
      const r = await fetch("metrics.json", { cache: "no-cache" });
      if (!r.ok) return;
      const m = await r.json();
      const fmt = {
        hit_rate: (v) => (v * 100).toFixed(0) + "%",
        faithfulness: (v) => (v * 100).toFixed(0) + "%",
        p95_latency_ms: (v) => (v / 1000).toFixed(1) + "s",
        n_questions: (v) => String(v)
      };
      document.querySelectorAll("[data-metric]").forEach((el) => {
        const k = el.dataset.metric;
        if (m[k] != null) el.textContent = fmt[k] ? fmt[k](m[k]) : m[k];
      });
      if (m.evaluated_at) {
        $("#quality-foot").innerHTML = `Last evaluated ${esc(new Date(m.evaluated_at).toLocaleDateString(undefined, { dateStyle: "medium" }))} on commit <code>${esc((m.commit || "").slice(0, 7))}</code>, logged to MLflow by CI.`;
      }
    } catch { /* metrics are optional */ }
  }

  // ---------------- Interactions ----------------
  function nav() {
    const navEl = $("#nav"), toggle = $(".nav-toggle"), links = $("#nav-links");
    const onScroll = () => navEl.classList.toggle("is-scrolled", window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      links.classList.toggle("is-open", open);
    });
    links.addEventListener("click", (e) => {
      if (e.target.closest("a")) { toggle.setAttribute("aria-expanded", "false"); links.classList.remove("is-open"); }
    });
  }

  function typewriter() {
    const el = $("#role-text"), roles = window.PORTFOLIO.roles;
    if (reduce) { el.textContent = roles.slice(0, 4).join(" · "); return; }
    let i = 0, ch = roles[0].length, dir = -1;
    const tick = () => {
      const word = roles[i];
      ch += dir;
      el.textContent = word.slice(0, ch);
      let delay = dir > 0 ? 70 : 35;
      if (dir > 0 && ch === word.length) { dir = -1; delay = 1800; }
      else if (dir < 0 && ch === 0) { dir = 1; i = (i + 1) % roles.length; delay = 250; }
      setTimeout(tick, delay);
    };
    setTimeout(tick, 2200);
  }

  function cursor() {
    if (!finePointer || reduce) return;
    const root = $(".cursor"), dot = $(".cursor-dot"), ring = $(".cursor-ring");
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    window.addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    document.addEventListener("pointerover", (e) => {
      root.classList.toggle("is-hover", !!e.target.closest("a, button, .pillar, .cert, input"));
    });
    (function loop() {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      dot.style.transform = `translate(${x}px, ${y}px)`;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(loop);
    })();
  }

  function magnetic() {
    if (!finePointer || reduce || !window.gsap) return;
    document.addEventListener("pointermove", (e) => {
      const m = e.target.closest(".magnetic");
      document.querySelectorAll(".magnetic.is-pulled").forEach((el) => {
        if (el !== m) { el.classList.remove("is-pulled"); gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, .4)" }); }
      });
      if (!m) return;
      const r = m.getBoundingClientRect();
      m.classList.add("is-pulled");
      gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4, ease: "power3.out" });
    }, { passive: true });
  }

  function tilt() {
    if (!finePointer || reduce || !window.gsap) return;
    document.querySelectorAll(".project").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(card, { rotateY: px * 5, rotateX: -py * 5, transformPerspective: 1100, duration: 0.5, ease: "power2.out" });
      });
      card.addEventListener("pointerleave", () => gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.8, ease: "expo.out" }));
    });
  }

  function certFilters() {
    const buttons = document.querySelectorAll(".cert-filters .chip");
    buttons.forEach((b) => b.addEventListener("click", () => {
      buttons.forEach((x) => { x.classList.toggle("is-active", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      const f = b.dataset.filter;
      const cards = document.querySelectorAll(".cert");
      cards.forEach((c) => c.classList.toggle("is-hidden", f !== "all" && c.dataset.pillar !== f));
      if (window.gsap && !reduce) gsap.fromTo(".cert:not(.is-hidden)", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.04, ease: "expo.out" });
    }));
  }

  // ---------------- Motion ----------------
  function motion() {
    const isStatic = new URLSearchParams(location.search).has("static");
    if (!window.gsap || reduce || isStatic) return; // content is visible by default
    gsap.registerPlugin(ScrollTrigger);

    // Smooth scroll
    if (window.Lenis) {
      const lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        if (id.length > 1 && document.querySelector(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -72 }); }
      }));
    }

    // The authored moment: hero intro
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.from(".hero-title .word", { yPercent: 110, duration: 1.2, stagger: 0.12 })
      .from(".hero-hello", { opacity: 0, y: 12, duration: 0.8 }, 0.15)
      .from(".hero-role, .hero-sub", { opacity: 0, y: 16, duration: 0.9, stagger: 0.08 }, 0.5)
      .from(".hero-actions > *", { opacity: 0, y: 16, duration: 0.8, stagger: 0.08 }, 0.65)
      .from(".badge-strip li", { opacity: 0, y: 10, duration: 0.6, stagger: 0.06 }, 0.8)
      .from(".avatar-frame", { opacity: 0, scale: 0.86, filter: "blur(12px)", duration: 1.4 }, 0.2)
      .from(".avatar-ring circle", { strokeDashoffset: 100, duration: 2, ease: "power2.inOut" }, 0.3)
      .from(".buddy", { opacity: 0, y: 60, rotate: -8, duration: 1.1, ease: "back.out(1.6)" }, 0.9)
      .from(".buddy-bubble", { opacity: 0, scale: 0.6, transformOrigin: "100% 100%", duration: 0.6, ease: "back.out(2)" }, 1.6)
      .from(".nav", { opacity: 0, y: -20, duration: 0.8 }, 0.4);

    // Buddy floats gently
    gsap.to(".buddy", { y: -10, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2 });

    // Reveals
    // Only hide what's below the fold, so nothing is ever invisible without a reason
    const below = gsap.utils.toArray(".reveal").filter((el) => el.getBoundingClientRect().top > innerHeight);
    gsap.set(below, { opacity: 0, y: 24 });
    ScrollTrigger.batch(below, {
      start: "top 88%",
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: "expo.out" })
    });

    // Pillars rise in sequence and counters run
    gsap.from(".pillar", {
      scrollTrigger: { trigger: ".pillars", start: "top 80%" },
      opacity: 0, y: 50, clipPath: "inset(30% 0 0 0)", duration: 1.1, stagger: 0.12, ease: "expo.out"
    });
    document.querySelectorAll(".pillar-count").forEach((el) => {
      const n = +el.dataset.count, small = el.querySelector("small").outerHTML, o = { v: 0 };
      el.innerHTML = 0 + small;
      gsap.to(o, { v: n, duration: 1.4, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%" },
        onUpdate: () => { el.innerHTML = Math.round(o.v) + small; } });
    });

    // Certificates
    // IntersectionObserver uses each card's real position, so cards always appear even if the
    // layout above changes after load (a stale ScrollTrigger left them invisible until a filter click).
    const certs = gsap.utils.toArray(".cert");
    gsap.set(certs, { opacity: 0, y: 30 });
    const certIO = new IntersectionObserver((entries) => {
      const shown = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      if (!shown.length) return;
      shown.forEach((el) => certIO.unobserve(el));
      gsap.to(shown, { opacity: 1, y: 0, duration: 0.9, stagger: 0.05, ease: "expo.out" });
    }, { rootMargin: "0px 0px -8% 0px" });
    certs.forEach((el) => certIO.observe(el));

    // Timeline progress draws with scroll
    gsap.to(".tl-progress", { scaleX: 1, ease: "none", scrollTrigger: { trigger: ".timeline", start: "top 85%", end: "bottom 55%", scrub: 0.6 } });
    gsap.from(".timeline li", { scrollTrigger: { trigger: ".timeline", start: "top 85%" }, opacity: 0, y: 20, duration: 0.8, stagger: 0.1, ease: "expo.out" });

    // RAG pipeline lights up step by step while in view
    const nodes = gsap.utils.toArray(".p-node");
    let step = 0, timer = null;
    ScrollTrigger.create({
      trigger: ".pipeline", start: "top 75%", end: "bottom 20%",
      onToggle: (self) => {
        clearInterval(timer);
        if (self.isActive) timer = setInterval(() => {
          nodes.forEach((n, i) => n.classList.toggle("is-active", i === step));
          step = (step + 1) % nodes.length;
        }, 700);
        else nodes.forEach((n) => n.classList.remove("is-active"));
      }
    });

    // Contact title
    gsap.fromTo(".contact-title", { opacity: 0, y: 40, filter: "blur(8px)" }, { scrollTrigger: { trigger: ".contact", start: "top 75%" }, opacity: 1, y: 0, filter: "blur(0px)", duration: 1.3, ease: "expo.out" });
  }

  document.addEventListener("DOMContentLoaded", () => {
    render();
    nav();
    typewriter();
    cursor();
    certFilters();
    loadMetrics();
    // GSAP scripts are deferred and loaded before this one, so they're ready here
    motion();
    magnetic();
    tilt();
  });
})();
