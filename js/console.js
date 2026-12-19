// Console theme: animated wave background, status-bar clock, horizontal home menu, skills library.
// Pure progressive enhancement: the page works the same without this file.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // ---------------- Wave background ----------------
  function waves() {
    const c = document.createElement("canvas");
    c.id = "console-bg";
    c.setAttribute("aria-hidden", "true");
    document.body.prepend(c);
    const ctx = c.getContext("2d");
    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = c.width = Math.floor(innerWidth * dpr);
      h = c.height = Math.floor(innerHeight * dpr);
    };
    resize();
    addEventListener("resize", resize);

    // Light ribbons: each is a sum of two sines drifting at its own speed.
    const ribbons = [
      { y: 0.58, amp: 0.07, len: 1.3, speed: 0.00012, width: 0.20, alpha: 0.10, rgb: "170,215,255" },
      { y: 0.64, amp: 0.05, len: 0.9, speed: -0.00009, width: 0.14, alpha: 0.08, rgb: "170,215,255" },
      { y: 0.70, amp: 0.06, len: 1.7, speed: 0.00007, width: 0.26, alpha: 0.06, rgb: "170,215,255" },
      { y: 0.30, amp: 0.05, len: 1.1, speed: -0.00006, width: 0.12, alpha: 0.07, rgb: "170,130,255" }, // violet
      { y: 0.42, amp: 0.04, len: 2.1, speed: 0.00010, width: 0.10, alpha: 0.06, rgb: "90,230,210" },  // teal
      { y: 0.84, amp: 0.05, len: 1.5, speed: -0.00011, width: 0.12, alpha: 0.05, rgb: "255,120,200" }, // pink
    ];

    // Pointer-following colour: a soft glow that eases toward the pointer and cycles hue,
    // plus a short trail of coloured sparks. Positions are recorded on pointermove and drawn in the rAF loop.
    const ptr = { x: 0.5, y: 0.4, tx: 0.5, ty: 0.4, on: false };
    const sparks = [];
    let lastSpark = 0;
    addEventListener("pointermove", (e) => {
      ptr.tx = e.clientX / innerWidth; ptr.ty = e.clientY / innerHeight; ptr.on = true;
      const now = performance.now();
      if (!reduce && now - lastSpark > 16 && sparks.length < 140) {
        lastSpark = now;
        sparks.push({ x: ptr.tx, y: ptr.ty, vx: (Math.random() - 0.5) * 0.0006, vy: (Math.random() - 0.5) * 0.0006 - 0.0003,
          r: Math.random() * 4 + 3, life: 1, hue: (now / 12 + Math.random() * 120) % 360 });
      }
    }, { passive: true });
    document.addEventListener("pointerleave", () => { ptr.on = false; });
    const motes = Array.from({ length: 46 }, () => ({
      x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4,
      s: Math.random() * 0.00004 + 0.00001, a: Math.random() * 0.5 + 0.2,
    }));

    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      for (const r of ribbons) {
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, `rgba(${r.rgb},0)`);
        grad.addColorStop(0.5, `rgba(${r.rgb},${r.alpha})`);
        grad.addColorStop(1, `rgba(${r.rgb},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        const steps = 64;
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * w;
          const p = (i / steps) * Math.PI * 2 * r.len;
          const y = (r.y + Math.sin(p + t * r.speed * 10) * r.amp + Math.sin(p * 2.3 - t * r.speed * 6) * r.amp * 0.4) * h;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        for (let i = steps; i >= 0; i--) {
          const x = (i / steps) * w;
          const p = (i / steps) * Math.PI * 2 * r.len;
          const y = (r.y + r.width * 0.5 + Math.sin(p * 1.1 + t * r.speed * 8) * r.amp) * h;
          ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      }
      // Pointer glow: eased follow, hue cycling through blue, violet, pink and teal.
      ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
      const hue = (250 + Math.sin(t / 2200) * 110 + 360) % 360; // violet -> pink -> teal -> cyan
      const gx = ptr.x * w, gy = ptr.y * h, gr = Math.max(w, h) * 0.26;
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      glow.addColorStop(0, `hsla(${hue},95%,62%,${ptr.on ? 0.34 : 0.14})`);
      glow.addColorStop(0.45, `hsla(${(hue + 60) % 360},90%,58%,${ptr.on ? 0.14 : 0.06})`);
      glow.addColorStop(1, "hsla(0,0%,0%,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      // Sparks: additive blending so overlapping colours brighten.
      ctx.globalCompositeOperation = "lighter";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx; sp.y += sp.vy; sp.life -= 0.012;
        if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.fillStyle = `hsla(${sp.hue},100%,65%,${sp.life * 0.8})`;
        ctx.beginPath();
        ctx.arc(sp.x * w, sp.y * h, sp.r * dpr * (0.4 + sp.life * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      for (const m of motes) {
        if (!reduce) { m.y -= m.s * 16; if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); } }
        ctx.fillStyle = `rgba(200,230,255,${m.a * (0.6 + 0.4 * Math.sin(t / 900 + m.x * 9))})`;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      if (running) raf = requestAnimationFrame(frame);
    }
    // Stop condition: the loop only runs while the tab is visible (and never with reduced motion).
    let running = false, raf = 0;
    const start = () => { if (!running && !reduce && !document.hidden) { running = true; raf = requestAnimationFrame(frame); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    requestAnimationFrame(frame); // first frame (the only one with reduced motion)
    start();
  }

  // ---------------- Status-bar clock ----------------
  function clock() {
    const nav = $(".nav nav");
    if (!nav) return;
    const el = document.createElement("span");
    el.className = "console-clock";
    el.setAttribute("aria-hidden", "true");
    nav.after(el);
    const tick = () => { el.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); };
    tick();
    setInterval(tick, 15000);
  }

  // ---------------- Home menu ----------------
  const ICONS = {
    profile: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    expertise: '<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    projects: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10l-2 2 2 2M16 10l2 2-2 2M13 9l-2 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    assistant: '<path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="10.5" r="1.2" fill="currentColor"/><circle cx="15" cy="10.5" r="1.2" fill="currentColor"/>',
    team: '<circle cx="8" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16.5" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.5 19a5.5 5.5 0 0 1 11 0M13.5 19a4 4 0 0 1 8 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    certs: '<circle cx="12" cy="9" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5-1.5-7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    skills: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    contact: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 6.5L12 13l8.5-6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  };
  const MENU = [
    { id: "about", icon: "profile", title: "Profile", text: "Who I am and what I work on", t1: "#3a8ef0", t2: "#1449a8" },
    { id: "expertise", icon: "expertise", title: "Expertise", text: "AI, Generative AI, MLOps and Azure, with evidence", t1: "#6a5cf0", t2: "#2f2a9a" },
    { id: "projects", icon: "projects", title: "Projects", text: "Things I built and shipped", t1: "#1fb3d6", t2: "#0d5f8c" },
    { id: "assistant", icon: "assistant", title: "RAG Assistant", text: "Ask the AI about my work, with sources", t1: "#2fc08a", t2: "#0f6a50" },
    { id: "contributions", icon: "team", title: "Team Work", text: "Hackathons, clubs and team projects", t1: "#f08a3a", t2: "#a14a12" },
    { id: "certifications", icon: "certs", title: "Certifications", text: "NVIDIA, IBM, DataCamp and Azure credentials", t1: "#e4b23a", t2: "#8f6510" },
    { id: "skills", icon: "skills", title: "Skills", text: "My skills library", t1: "#d65aa8", t2: "#7d1f60" },
    { id: "contact", icon: "contact", title: "Contact", text: "Hire me or say hello", t1: "#8aa0c0", t2: "#3b4c68" },
  ].filter((m) => document.getElementById(m.id));

  function homeMenu() {
    const hero = $("#top");
    if (!hero || !MENU.length) return;
    const sec = document.createElement("section");
    sec.className = "home-menu";
    sec.setAttribute("aria-label", "Home menu");
    sec.innerHTML = `<div class="home-menu-inner">
      <ul class="home-row" role="list">${MENU.map((m, i) => `
        <li${i === 0 ? ' class="is-active"' : ""}><a class="home-tile${i === 0 ? " is-active" : ""}" href="#${m.id}" data-i="${i}" style="--t1:${m.t1};--t2:${m.t2}" aria-label="${esc(m.title)}: ${esc(m.text)}">
          <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[m.icon]}</svg></a></li>`).join("")}
      </ul>
      <div class="home-caption" aria-hidden="true"><h2></h2><p></p></div>
    </div>`;
    hero.after(sec);

    const tiles = [...sec.querySelectorAll(".home-tile")];
    const cap = sec.querySelector(".home-caption");
    let active = 0;
    const select = (i, focus) => {
      active = (i + tiles.length) % tiles.length;
      tiles.forEach((t, k) => {
        t.classList.toggle("is-active", k === active);
        t.parentElement.classList.toggle("is-active", k === active); // shifts later tiles via CSS
      });
      if (cap.dataset.i !== String(active)) {
        cap.dataset.i = active;
        cap.querySelector("h2").textContent = MENU[active].title;
        cap.querySelector("p").textContent = MENU[active].text;
        // One-shot opacity + transform fade (compositor only), restarted on each change.
        cap.classList.remove("is-in"); void cap.offsetWidth; cap.classList.add("is-in");
      }
      if (focus) tiles[active].focus({ preventScroll: true });
      // Scroll only the tile row (scrollIntoView would also scroll the page).
      const row = tiles[active].closest(".home-row");
      const li = tiles[active].parentElement;
      const left = li.offsetLeft - row.offsetLeft, right = left + li.offsetWidth * 1.5 + 24;
      if (left < row.scrollLeft) row.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
      else if (right > row.scrollLeft + row.clientWidth) row.scrollTo({ left: right - row.clientWidth, behavior: reduce ? "auto" : "smooth" });
    };
    tiles.forEach((t, i) => {
      t.addEventListener("mouseenter", () => select(i));
      t.addEventListener("focus", () => select(i));
      t.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); select(active + 1, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); select(active - 1, true); }
      });
    });
    select(0);
  }

  // ---------------- Skills library ----------------
  // One OKLCH family: same lightness and chroma for every group, hues spread across the cool
  // side of the wheel (mint -> cyan -> azure -> violet -> orchid) so they sit well on the blue theme.
  const GROUP_COLORS = [
    ["oklch(0.68 0.16 290)", "oklch(0.46 0.15 285)"], // Generative AI: violet
    ["oklch(0.68 0.14 255)", "oklch(0.46 0.14 260)"], // AI / ML: azure
    ["oklch(0.72 0.12 215)", "oklch(0.50 0.11 222)"], // MLOps & Cloud: cyan
    ["oklch(0.75 0.12 172)", "oklch(0.52 0.10 178)"], // Data: mint
    ["oklch(0.70 0.15 330)", "oklch(0.48 0.14 335)"]  // Software: orchid
  ];
  const mono = (name) => {
    const words = name.replace(/[^A-Za-z0-9+#/ ]/g, " ").split(/[\s/]+/).filter(Boolean);
    if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
    return name.length <= 3 ? name : name.slice(0, 2);
  };
  const GROUP_ICONS = {
    "generative ai": '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" fill="currentColor"/><path d="M18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="currentColor"/>',
    "ai / ml": '<rect x="6" y="6" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="currentColor"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    "mlops & cloud": '<path d="M7.5 18.5h9.5a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.6 1.2A3.4 3.4 0 0 0 7.5 18.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 14.5l2-2 2 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    data: '<ellipse cx="12" cy="6" rx="7" ry="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 6v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6M5 12v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    software: '<path d="M8.5 8L4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  function skillsLibrary() {
    const groups = document.querySelectorAll("#skill-groups .skill-group");
    groups.forEach((g, gi) => {
      const [t1, t2] = GROUP_COLORS[gi % GROUP_COLORS.length];
      g.style.setProperty("--t1", t1);
      g.style.setProperty("--t2", t2);
      const items = g.querySelectorAll("li");
      const h3 = g.querySelector("h3");
      if (h3) {
        const icon = GROUP_ICONS[h3.textContent.trim().toLowerCase()] || GROUP_ICONS.software;
        const head = document.createElement("div");
        head.className = "sg-head";
        head.innerHTML = `<span class="sg-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${icon}</svg></span>`;
        h3.replaceWith(head);
        head.append(h3);
        head.insertAdjacentHTML("beforeend", `<span class="sg-count">${items.length} skills</span>`);
      }
      items.forEach((li, k) => {
        const name = li.textContent;
        li.className = "skill-chip";
        li.style.setProperty("--i", k);
        li.innerHTML = `<span class="mono" aria-hidden="true">${esc(mono(name))}</span><span class="name">${esc(name)}</span>`;
      });
    });
    // Chips cascade in the first time each card scrolls into view.
    if (reduce || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("sk-anim");
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("sk-in");
      io.unobserve(e.target);
    }), { threshold: 0.2 });
    groups.forEach((g) => io.observe(g));
  }

  // ---------------- Pointer spotlight ----------------
  // Small surfaces only: a radial highlight follows the pointer.
  // Pointer positions are read once per event and written in the next frame (no read/write interleaving).
  function spotlight() {
    if (reduce || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const sel = ".home-tile"; // cards get the flashlight in js/interact.js
    let pending = null;
    document.addEventListener("pointermove", (e) => {
      const el = e.target.closest(sel);
      if (!el) return;
      const r = el.getBoundingClientRect();
      pending = { el, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
      requestAnimationFrame(() => {
        if (!pending) return;
        const { el: t, x, y } = pending; pending = null;
        t.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        t.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      });
    }, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    waves();
    clock();
    homeMenu();
    skillsLibrary();
    spotlight();
  });
})();
