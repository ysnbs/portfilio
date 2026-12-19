/* Pointer interactions (fine pointers only):
   1. Flashlight: one pointer lights the surface and the nearest border segment of every
      card within reach, neighbours across gutters included (gradient-border-flashlight).
   2. Tilt: cards and home tiles tilt toward the pointer in 3D and lag a beat behind it,
      then ease back to rest (holo-style followers). Uses the individual `rotate` property,
      so it never fights GSAP, which owns `transform`.
   3. Magnet: skill chips lean slightly toward the pointer.
   Every write happens in one rAF after all reads. The rAF loop stops once everything settles. */
(function () {
  "use strict";
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const LIGHT_SEL = ".skill-group, .cert, .pillar, .project";
  const RADIUS = 255;
  const TILT = { ".home-tile": 8, ".cert": 6, ".pillar": 5, ".skill-group": 3.5 };
  const TILT_SEL = Object.keys(TILT).join(", ");
  const FOLLOW = 0.14; // share of the remaining gap closed per frame

  let px = -1e4, py = -1e4, lightQueued = false;
  let hovered = null;                 // element currently under the pointer for tilt
  const tilts = new Map();            // el -> { x, y, tx, ty, max }
  let tiltRunning = false;
  let chip = null, chipX = 0, chipY = 0, chipQueued = false;

  // ---------- Flashlight ----------
  function lightFrame() {
    lightQueued = false;
    const els = [...document.querySelectorAll(LIGHT_SEL)];
    const rects = els.map((e) => e.getBoundingClientRect()); // all reads first
    const vh = innerHeight;
    els.forEach((el, i) => {
      const r = rects[i];
      if (r.bottom < -RADIUS || r.top > vh + RADIUS || r.width === 0) {
        if (el.classList.contains("is-lit")) el.classList.remove("is-lit");
        return;
      }
      const x = px - r.left, y = py - r.top;
      const dx = Math.max(0, -x, x - r.width), dy = Math.max(0, -y, y - r.height);
      const lit = Math.hypot(dx, dy) < RADIUS;
      if (lit) {
        if (!el.querySelector(":scope > .fl")) {
          const fl = document.createElement("span");
          fl.className = "fl";
          fl.setAttribute("aria-hidden", "true");
          el.appendChild(fl);
        }
        // Unclamped: a neighbour's border picks up the right part of the light.
        el.style.setProperty("--fx", `${x.toFixed(1)}px`);
        el.style.setProperty("--fy", `${y.toFixed(1)}px`);
      }
      el.classList.toggle("is-lit", lit);
    });
  }
  const queueLight = () => { if (!lightQueued) { lightQueued = true; requestAnimationFrame(lightFrame); } };
  const clearLight = () => {
    px = py = -1e4;
    document.querySelectorAll(".is-lit").forEach((el) => el.classList.remove("is-lit"));
  };

  // ---------- Tilt ----------
  function tiltFrame() {
    let busy = false;
    tilts.forEach((s, el) => {
      s.x += (s.tx - s.x) * FOLLOW;
      s.y += (s.ty - s.y) * FOLLOW;
      const len = Math.hypot(s.x, s.y);
      if (len < 0.002 && s.tx === 0 && s.ty === 0) {
        el.style.rotate = "";
        tilts.delete(el);
        return;
      }
      busy = true;
      // Axis-angle: rotate around (-y, x, 0), so the side under the pointer dips away.
      el.style.rotate = `${(-s.y).toFixed(4)} ${s.x.toFixed(4)} 0 ${(len * s.max).toFixed(3)}deg`;
    });
    tiltRunning = busy;
    if (busy) requestAnimationFrame(tiltFrame);
  }
  const runTilt = () => { if (!tiltRunning) { tiltRunning = true; requestAnimationFrame(tiltFrame); } };

  function setTilt(el, e) {
    let max = 0;
    for (const sel in TILT) if (el.matches(sel)) { max = TILT[sel]; break; }
    const r = el.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    const s = tilts.get(el) || { x: 0, y: 0, tx: 0, ty: 0, max };
    s.tx = nx; s.ty = ny; s.max = max;
    tilts.set(el, s);
    if (el.parentElement && !el.parentElement.dataset.persp) {
      el.parentElement.dataset.persp = "1";
      el.parentElement.style.perspective = "1100px";
    }
    runTilt();
  }
  function releaseTilt(el) {
    const s = tilts.get(el);
    if (s) { s.tx = 0; s.ty = 0; runTilt(); }
  }

  // ---------- Magnetic chips ----------
  function chipFrame() {
    chipQueued = false;
    if (!chip) return;
    chip.style.setProperty("--cx", chipX.toFixed(3));
    chip.style.setProperty("--cy", chipY.toFixed(3));
  }

  function onMove(e) {
    px = e.clientX; py = e.clientY;
    queueLight();
    if (reduce) return;

    const t = e.target.closest ? e.target.closest(TILT_SEL) : null;
    if (t !== hovered) { if (hovered) releaseTilt(hovered); hovered = t; }
    if (t) setTilt(t, e);

    const c = e.target.closest ? e.target.closest(".skill-chip") : null;
    if (c !== chip) {
      if (chip) { chip.style.removeProperty("--cx"); chip.style.removeProperty("--cy"); }
      chip = c;
    }
    if (c) {
      const r = c.getBoundingClientRect();
      chipX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      chipY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!chipQueued) { chipQueued = true; requestAnimationFrame(chipFrame); }
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.addEventListener("pointermove", onMove, { passive: true });
    // Stationary pointer + scrolling content: recompute which cards are lit.
    window.addEventListener("scroll", () => { if (px > -1e4) queueLight(); }, { passive: true });
    window.addEventListener("resize", () => { if (px > -1e4) queueLight(); }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => {
      clearLight();
      if (hovered) { releaseTilt(hovered); hovered = null; }
    });
    window.addEventListener("blur", clearLight);
    document.addEventListener("pointercancel", clearLight);
  });
})();
