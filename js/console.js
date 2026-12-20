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

    // Pointer-following colour: a soft PS-blue glow that eases toward the pointer, plus a
    // "snake" of linked segments in the controller face-button colours chasing the pointer.
    // Positions are recorded on pointermove and drawn in the rAF loop.
    const ptr = { x: 0.5, y: 0.4, tx: 0.5, ty: 0.4, on: false };
    addEventListener("pointermove", (e) => {
      ptr.tx = e.clientX / innerWidth; ptr.ty = e.clientY / innerHeight; ptr.on = true;
    }, { passive: true });
    document.addEventListener("pointerleave", () => { ptr.on = false; });
    // Face-button colours: triangle teal, circle red, cross blue, square pink.
    const PS = [[64, 226, 190], [255, 92, 110], [110, 160, 255], [240, 130, 220]];
    const SEGS = 40;
    const snake = Array.from({ length: SEGS }, () => ({ x: -100, y: -100 }));
    let snakeAlpha = 0, snakeLive = false;
    const motes = Array.from({ length: 46 }, () => ({
      x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4,
      s: Math.random() * 0.00004 + 0.00001, a: Math.random() * 0.5 + 0.2,
    }));

    // Flux trail: a follow-the-leader spine chases the pointer, and four light strands in the
    // face-button colours braid along it, gathered at the head and fanning out toward the tail,
    // while small motes drift off the stream.
    const motesFlux = [];
    function strokeStrand(off, amp, phase, rgb, width, alpha) {
      // Offset each spine point sideways, then draw one smooth curve through the midpoints.
      const pts = [];
      for (let i = 0; i < SEGS; i++) {
        const a = snake[Math.max(0, i - 1)], b = snake[Math.min(SEGS - 1, i + 1)];
        let nx = -(b.y - a.y), ny = b.x - a.x;
        const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        const k = i / (SEGS - 1);
        const o = Math.sin(off - i * 0.32 + phase) * amp * Math.pow(k, 0.7);
        pts.push([snake[i].x + nx * o, snake[i].y + ny * o]);
      }
      const head = pts[0], tail = pts[SEGS - 1];
      const g = ctx.createLinearGradient(head[0], head[1], tail[0], tail[1]);
      g.addColorStop(0, `rgba(${rgb},${alpha})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.strokeStyle = g;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(head[0], head[1]);
      for (let i = 1; i < SEGS - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      ctx.stroke();
    }
    function drawSnake(t) {
      const hx = ptr.tx * w, hy = ptr.ty * h;
      if (!snakeLive && ptr.on) { snake.forEach((p) => { p.x = hx; p.y = hy; }); snakeLive = true; }
      if (!snakeLive) return;
      snakeAlpha += ((ptr.on ? 1 : 0) - snakeAlpha) * 0.08;
      if (snakeAlpha < 0.01 && !ptr.on) { snakeLive = false; motesFlux.length = 0; return; }
      const head = snake[0];
      head.x += (hx - head.x) * 0.3; head.y += (hy - head.y) * 0.3;
      const gap = 12 * dpr;
      for (let i = 1; i < SEGS; i++) {
        const a = snake[i - 1], b = snake[i];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        if (d > gap) { b.x = a.x + (dx / d) * gap; b.y = a.y + (dy / d) * gap; }
        else { b.x += (a.x - b.x) * 0.06; b.y += (a.y - b.y) * 0.06; } // tail gathers in when still
      }
      const flow = t / 180;
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      // Wide soft glow under the strands.
      strokeStrand(flow, 0, 0, "90,150,255", 22 * dpr, 0.12 * snakeAlpha);
      PS.forEach((c, j) => {
        strokeStrand(flow, 16 * dpr, j * (Math.PI / 2), c.join(","), 2.6 * dpr, 0.9 * snakeAlpha);
      });
      // Motes shed from random points of the stream.
      if (ptr.on && motesFlux.length < 70 && Math.random() < 0.6) {
        const i = 4 + Math.floor(Math.random() * (SEGS - 5));
        const c = PS[Math.floor(Math.random() * 4)];
        motesFlux.push({ x: snake[i].x, y: snake[i].y, vx: (Math.random() - 0.5) * 0.6 * dpr, vy: (Math.random() - 0.5) * 0.6 * dpr - 0.2 * dpr, life: 1, rgb: c.join(",") });
      }
      for (let i = motesFlux.length - 1; i >= 0; i--) {
        const m = motesFlux[i];
        m.x += m.vx; m.y += m.vy; m.life -= 0.02;
        if (m.life <= 0) { motesFlux.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(${m.rgb},${m.life * 0.7 * snakeAlpha})`;
        ctx.beginPath(); ctx.arc(m.x, m.y, (1 + m.life * 1.8) * dpr, 0, Math.PI * 2); ctx.fill();
      }
      // Bright core at the head.
      const hg = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 30 * dpr);
      hg.addColorStop(0, `rgba(200,225,255,${0.6 * snakeAlpha})`);
      hg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = hg;
      ctx.fillRect(head.x - 30 * dpr, head.y - 30 * dpr, 60 * dpr, 60 * dpr);
      ctx.globalCompositeOperation = "source-over";
    }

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
      // Pointer glow: eased follow, hue drifting between PS blue and cyan.
      ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
      const hue = 215 + Math.sin(t / 2600) * 18;
      const gx = ptr.x * w, gy = ptr.y * h, gr = Math.max(w, h) * 0.26;
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      glow.addColorStop(0, `hsla(${hue},95%,60%,${ptr.on ? 0.26 : 0.12})`);
      glow.addColorStop(0.5, `hsla(${hue + 20},90%,55%,${ptr.on ? 0.1 : 0.05})`);
      glow.addColorStop(1, "hsla(0,0%,0%,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      if (!reduce) drawSnake(t);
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
    const bare = name.replace(/^\./, "");   // ".NET" -> "NET"
    return bare.length <= 3 ? bare : bare.slice(0, 2);
  };
  const GROUP_ICONS = {
    "generative ai": '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" fill="currentColor"/><path d="M18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="currentColor"/>',
    "ai / ml": '<rect x="6" y="6" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="currentColor"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    "mlops & cloud": '<path d="M7.5 18.5h9.5a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.6 1.2A3.4 3.4 0 0 0 7.5 18.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 14.5l2-2 2 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    data: '<ellipse cx="12" cy="6" rx="7" ry="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 6v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6M5 12v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    software: '<path d="M8.5 8L4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  // Lineup board, broadcast style: categories stacked on the left; picking one sends its
  // skills onto the board as numbered rows, each wiped in by a sweeping colour stripe.
  function skillsLibrary() {
    const host = $("#skill-groups");
    const data = (window.PORTFOLIO && window.PORTFOLIO.skills) || [];
    if (!host || !data.length) return;
    const icon = (name) => GROUP_ICONS[name.trim().toLowerCase()] || GROUP_ICONS.software;
    const colors = (i) => GROUP_COLORS[i % GROUP_COLORS.length];
    host.classList.add("lineup");
    host.innerHTML = `
      <div class="lu-tabs" role="tablist" aria-label="Skill categories" aria-orientation="vertical">${data.map((g, i) => `
        <button class="lu-tab" type="button" role="tab" id="lu-tab-${i}" aria-controls="lu-panel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"
          style="--t1:${colors(i)[0]};--t2:${colors(i)[1]}">
          <span class="sg-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${icon(g.group)}</svg></span>
          <span class="lu-tab-name">${esc(g.group)}</span>
          <span class="lu-tab-count">${g.items.length}</span>
        </button>`).join("")}
      </div>
      <div class="lu-board" id="lu-panel" role="tabpanel" aria-labelledby="lu-tab-0"></div>`;
    const tabs = [...host.querySelectorAll(".lu-tab")];
    const board = host.querySelector(".lu-board");
    let current = -1, timer = 0;

    const render = (i) => {
      const g = data[i];
      const [t1, t2] = colors(i);
      board.style.setProperty("--t1", t1);
      board.style.setProperty("--t2", t2);
      board.setAttribute("aria-labelledby", `lu-tab-${i}`);
      board.innerHTML = `
        <div class="lu-head">
          <span class="lu-bar" aria-hidden="true"></span>
          <span class="sg-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${icon(g.group)}</svg></span>
          <div class="lu-title"><span class="lu-kicker">Starting lineup</span><h3>${esc(g.group)}</h3></div>
          <span class="lu-big" aria-hidden="true">${String(g.items.length).padStart(2, "0")}</span>
        </div>
        <ol class="lu-list" style="--rows:${Math.ceil(g.items.length / 2)}">${g.items.map((name, k) => `
          <li class="lu-row" style="--i:${k}">
            <span class="lu-num" aria-hidden="true">${String(k + 1).padStart(2, "0")}</span>
            <span class="mono" aria-hidden="true">${esc(mono(name))}</span>
            <span class="name">${esc(name)}</span>
          </li>`).join("")}
        </ol>`;
    };

    const select = (i, focus) => {
      i = (i + tabs.length) % tabs.length;
      if (focus) tabs[i].focus();
      if (i === current) return;
      tabs.forEach((t, k) => {
        t.setAttribute("aria-selected", String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      const first = current === -1;
      current = i;
      clearTimeout(timer);
      if (first || reduce) { render(i); board.classList.add("is-play"); return; }
      // Old lineup leaves quickly, then the new one walks out.
      board.classList.add("is-out");
      timer = setTimeout(() => {
        render(i);
        board.classList.remove("is-out", "is-play");
        void board.offsetWidth; // restart the entrance animations
        board.classList.add("is-play");
      }, 220);
    };

    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(i));
      t.addEventListener("keydown", (e) => {
        const k = e.key;
        if (k === "ArrowDown" || k === "ArrowRight") { e.preventDefault(); select(current + 1, true); }
        if (k === "ArrowUp" || k === "ArrowLeft") { e.preventDefault(); select(current - 1, true); }
        if (k === "Home") { e.preventDefault(); select(0, true); }
        if (k === "End") { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });

    render(0);
    current = 0;
    // The first lineup plays when the board scrolls into view.
    if (reduce || !("IntersectionObserver" in window)) { board.classList.add("is-play"); return; }
    document.documentElement.classList.add("lu-anim");
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      board.classList.add("is-play");
      io.disconnect();
    }, { threshold: 0.25 });
    io.observe(board);
  }

  // Certificates get the same lineup treatment: filter chips become a vertical team list,
  // the grid sits on a board, and each visible card is wiped in by a colour stripe.
  const PILLAR_COLORS = {
    all:   ["oklch(0.72 0.12 245)", "oklch(0.48 0.13 255)"],
    genai: GROUP_COLORS[0], ai: ["oklch(0.68 0.14 268)", "oklch(0.46 0.14 270)"],
    mlops: GROUP_COLORS[2], azure: ["oklch(0.72 0.13 238)", "oklch(0.50 0.13 245)"], data: GROUP_COLORS[3]
  };
  function certBoard() {
    const filters = $(".cert-filters"), grid = $("#cert-grid");
    if (!filters || !grid) return;
    const wrap = document.createElement("div");
    wrap.className = "cert-lineup";
    const board = document.createElement("div");
    board.className = "lu-board cert-board";
    board.innerHTML = `<div class="lu-head">
        <span class="lu-bar" aria-hidden="true"></span>
        <div class="lu-title"><span class="lu-kicker">Certified squad</span><h3></h3></div>
        <span class="lu-big" aria-hidden="true"></span>
      </div>`;
    grid.before(wrap);
    wrap.append(filters, board);
    board.append(grid);
    filters.setAttribute("aria-orientation", "vertical");

    const cards = [...grid.querySelectorAll(".cert")];
    cards.forEach((c) => {
      const [t1, t2] = PILLAR_COLORS[c.dataset.pillar] || PILLAR_COLORS.all;
      c.style.setProperty("--t1", t1); c.style.setProperty("--t2", t2);
    });
    const chips = [...filters.querySelectorAll(".chip")];
    chips.forEach((b) => {
      const f = b.dataset.filter;
      const [t1, t2] = PILLAR_COLORS[f] || PILLAR_COLORS.all;
      b.style.setProperty("--t1", t1); b.style.setProperty("--t2", t2);
      const n = f === "all" ? cards.length : cards.filter((c) => c.dataset.pillar === f).length;
      b.innerHTML = `<span class="lu-tab-name">${esc(b.textContent.trim())}</span><span class="lu-tab-count">${n}</span>`;
    });

    const play = (animate) => {
      const active = filters.querySelector(".chip.is-active") || chips[0];
      const [t1, t2] = PILLAR_COLORS[active.dataset.filter] || PILLAR_COLORS.all;
      board.style.setProperty("--t1", t1); board.style.setProperty("--t2", t2);
      board.querySelector("h3").textContent = active.dataset.filter === "all" ? "All certifications" : active.querySelector(".lu-tab-name").textContent;
      const visible = cards.filter((c) => !c.classList.contains("is-hidden"));
      board.querySelector(".lu-big").textContent = String(visible.length).padStart(2, "0");
      visible.forEach((c, i) => c.style.setProperty("--i", i));
      if (!animate) return;
      board.classList.remove("is-play");
      void board.offsetWidth; // restart the entrance animations
      board.classList.add("is-play");
    };
    // main.js toggles .is-hidden in its own click handler (registered first), then we replay.
    chips.forEach((b) => b.addEventListener("click", () => play(!reduce)));
    play(false);
    if (reduce || !("IntersectionObserver" in window)) { board.classList.add("is-play"); return; }
    document.documentElement.classList.add("lu-anim");
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      board.classList.add("is-play");
      io.disconnect();
    }, { threshold: 0.15 });
    io.observe(board);
  }

  // Learning path: a runner light travels the line; each milestone "unlocks" (dot pop and ring
  // burst, like a trophy) as the runner reaches it, then its card rises in. CSS does the motion;
  // this only sets the timing variables and starts it once the path is on screen.
  function learningPath() {
    const tl = $("#timeline");
    if (!tl) return;
    const items = [...tl.querySelectorAll("li")];
    if (!items.length) return;
    tl.style.setProperty("--n", items.length);
    items.forEach((li, i) => li.style.setProperty("--i", i));
    tl.insertAdjacentHTML("afterbegin", '<span class="tl-runner" aria-hidden="true"></span>');
    if (reduce || !("IntersectionObserver" in window)) { tl.classList.add("is-play", "is-static"); return; }
    document.documentElement.classList.add("tl-anim");
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      tl.classList.add("is-play");
      io.disconnect();
    }, { threshold: 0.35 });
    io.observe(tl);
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
    certBoard();
    learningPath();
    spotlight();
  });
})();
