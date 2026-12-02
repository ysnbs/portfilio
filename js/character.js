// Buddy character: pupils follow the pointer, blinks, idles, and "talks" while the assistant streams.
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const eyes = [];
  let pointer = null;           // {x, y} in viewport coords, null when idle
  let lastMove = 0;
  let idleTarget = { x: 0, y: 0 };

  function collect() {
    document.querySelectorAll("svg .eye").forEach((g) => {
      const svg = g.ownerSVGElement;
      const pupil = g.querySelector(".pupil");
      const glint = g.querySelector(".glint");
      const white = g.querySelector(".eye-white, circle:not(.pupil):not(.glint)");
      const cx = parseFloat(g.dataset.cx), cy = parseFloat(g.dataset.cy);
      const r = parseFloat(white.getAttribute("r") || white.getAttribute("rx"));
      const pr = parseFloat(pupil.getAttribute("r"));
      eyes.push({ g, svg, pupil, glint, cx, cy, max: (r - pr) * 0.9, cur: { x: 0, y: 0 } });
      g.style.transformBox = "fill-box";
      g.style.transformOrigin = "center";
    });
  }

  function onMove(x, y) {
    pointer = { x, y };
    lastMove = performance.now();
  }
  window.addEventListener("pointermove", (e) => onMove(e.clientX, e.clientY), { passive: true });
  window.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) onMove(t.clientX, t.clientY); }, { passive: true });

  function svgCenter(eye) {
    const ctm = eye.svg.getScreenCTM();
    if (!ctm) return null;
    const pt = eye.svg.createSVGPoint();
    pt.x = eye.cx; pt.y = eye.cy;
    const p = pt.matrixTransform(ctm);
    return { x: p.x, y: p.y, scale: ctm.a };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const idle = !pointer || now - lastMove > 3500;
    if (idle && Math.random() < 0.012) {
      idleTarget = { x: (Math.random() - 0.5) * 1.6, y: (Math.random() - 0.5) * 1.0 };
    }
    for (const e of eyes) {
      const c = svgCenter(e);
      if (!c) continue;
      let tx, ty;
      if (idle) {
        tx = idleTarget.x * e.max; ty = idleTarget.y * e.max;
      } else {
        const dx = pointer.x - c.x, dy = pointer.y - c.y;
        const ang = Math.atan2(dy, dx);
        const dist = Math.hypot(dx, dy) / Math.max(c.scale, 0.001);
        const k = Math.min(dist / 120, 1); // closer pointer = less offset
        tx = Math.cos(ang) * e.max * k; ty = Math.sin(ang) * e.max * k;
      }
      const ease = reduce ? 1 : 0.18;
      e.cur.x += (tx - e.cur.x) * ease;
      e.cur.y += (ty - e.cur.y) * ease;
      const tr = `translate(${e.cur.x.toFixed(2)}px, ${e.cur.y.toFixed(2)}px)`;
      e.pupil.style.transform = tr;
      if (e.glint) e.glint.style.transform = tr;
    }
  }

  function blink() {
    if (!reduce) {
      eyes.forEach((e) => {
        e.g.animate(
          [{ transform: "scaleY(1)" }, { transform: "scaleY(0.08)" }, { transform: "scaleY(1)" }],
          { duration: 170, easing: "ease-in-out" }
        );
      });
    }
    setTimeout(blink, 2200 + Math.random() * 3800);
  }

  // Talking mouth
  let talkTimer = null;
  const OPEN = "M86 140 Q100 156 114 140", SHUT = "M86 142 Q100 150 114 142";
  function talk(on) {
    const mouth = document.querySelector(".buddy-svg .mouth");
    if (!mouth) return;
    clearInterval(talkTimer);
    if (on && !reduce) {
      let open = false;
      talkTimer = setInterval(() => { open = !open; mouth.setAttribute("d", open ? OPEN : SHUT); }, 140);
    } else {
      mouth.setAttribute("d", SHUT);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    collect();
    requestAnimationFrame(frame);
    setTimeout(blink, 1500);
    const buddy = document.getElementById("buddy");
    if (buddy) {
      buddy.style.cursor = "pointer";
      buddy.addEventListener("click", () => window.Chat && window.Chat.open());
    }
  });

  window.Buddy = { talk };
})();
