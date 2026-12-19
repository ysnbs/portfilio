/* Console UI sounds: original tones synthesised with the Web Audio API (no audio files).
   Audio starts only after the first user gesture (browser autoplay rules).
   The bottom-left toggle mutes it; the choice is saved in localStorage. */
(function () {
  "use strict";

  const KEY = "portf-sound";
  let enabled = localStorage.getItem(KEY) !== "off";
  let ctx = null;
  let master = null;
  let booted = false;
  let lastHover = 0;
  let lastEl = null;

  function audio() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.6;

    // Short feedback delay gives the tones a soft, roomy tail.
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.13;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    master.connect(ctx.destination);
    master.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wet);
    wet.connect(ctx.destination);
    return ctx;
  }

  // One enveloped oscillator note.
  function tone(freq, start, dur, type, peak) {
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak || 0.5, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  const SOUNDS = {
    // Soft glassy tick when focus moves between tiles.
    move() { tone(1318, 0, 0.1, "sine", 0.4); tone(2637, 0, 0.06, "sine", 0.1); },
    // Rising two-note chime on select / click.
    select() { tone(784, 0, 0.18, "triangle", 0.35); tone(1175, 0.06, 0.32, "sine", 0.3); },
    // Gentle low blip when the panel or chat opens.
    open() { tone(523, 0, 0.2, "sine", 0.3); tone(784, 0.05, 0.25, "sine", 0.22); },
    // Airy swell played once on the first interaction.
    boot() {
      [261.6, 392, 523.3, 659.3].forEach((f, i) => tone(f, i * 0.09, 1.6, "sine", 0.16));
      tone(1046.5, 0.42, 1.2, "triangle", 0.06);
    },
  };

  function play(name) {
    if (!enabled) return;
    if (!audio()) return;
    if (ctx.state === "suspended") ctx.resume();
    SOUNDS[name]();
  }

  function unlock() {
    if (booted) return;
    booted = true;
    if (enabled && audio()) {
      ctx.resume().then(() => play("boot"));
    }
  }

  const MOVE_SEL = ".home-tile, .lu-tab, .lu-row, .nav a, .filter, .project, .card";
  const SELECT_SEL = "a, button, .home-tile, [role='button']";

  function onHover(e) {
    const el = e.target.closest && e.target.closest(MOVE_SEL);
    if (!el || el === lastEl) return;
    lastEl = el;
    const now = performance.now();
    if (now - lastHover < 70) return;
    lastHover = now;
    play("move");
  }

  function onClick(e) {
    const el = e.target.closest && e.target.closest(SELECT_SEL);
    if (!el || el.classList.contains("sound-toggle")) return;
    play(/chat/i.test(el.className + " " + (el.id || "")) ? "open" : "select");
  }

  function onFocus(e) {
    // Keyboard navigation (arrow keys in the home menu, Tab) moves focus.
    if (e.target.matches && e.target.matches(".home-tile")) play("move");
  }

  function toggleButton() {
    const btn = document.createElement("button");
    btn.className = "sound-toggle";
    btn.type = "button";
    const sync = () => {
      btn.setAttribute("aria-pressed", String(enabled));
      btn.setAttribute("aria-label", enabled ? "Mute interface sounds" : "Turn on interface sounds");
      btn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>
        ${enabled
          ? '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
          : '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'}
      </svg>`;
    };
    sync();
    btn.addEventListener("click", () => {
      enabled = !enabled;
      localStorage.setItem(KEY, enabled ? "on" : "off");
      sync();
      if (enabled) play("select");
    });
    document.body.appendChild(btn);
  }

  document.addEventListener("DOMContentLoaded", () => {
    toggleButton();
    ["pointerdown", "keydown"].forEach((t) =>
      window.addEventListener(t, unlock, { once: true, passive: true }));
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.addEventListener("pointerover", onHover, { passive: true });
    }
    document.addEventListener("click", onClick, true);
    document.addEventListener("focusin", onFocus);
  });
})();
