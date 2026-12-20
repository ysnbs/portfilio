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
    // "interactive" asks the OS for the smallest output buffer, so sounds start right away.
    ctx = new AC({ latencyHint: "interactive" });
    master = ctx.createGain();
    master.gain.value = 0.6;

    // Short feedback delay gives the tones a soft, roomy tail.
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.07;
    const fb = ctx.createGain();
    fb.gain.value = 0.18;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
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
    g.gain.exponentialRampToValueAtTime(peak || 0.5, t + 0.004); // near-instant attack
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
    select() { tone(784, 0, 0.16, "triangle", 0.4); tone(1175, 0.035, 0.28, "sine", 0.3); },
    // Gentle low blip when the panel or chat opens.
    open() { tone(523, 0, 0.2, "sine", 0.35); tone(784, 0.035, 0.25, "sine", 0.25); },
    // Start-screen chime: a quick rising arpeggio with a soft shimmer on top.
    start() {
      [392, 523.3, 659.3, 784].forEach((f, i) => tone(f, i * 0.07, 1.1, "sine", 0.28));
      tone(1568, 0.28, 0.9, "triangle", 0.08);
    },
  };

  // ---- Background music: an original ambient loop in the spirit of a console home menu ----
  // Slow airy pad chords with scattered soft chimes, all synthesised (no audio file to download).
  // It plays quietly under the UI sounds, fades in after the first press, pauses in a hidden tab,
  // and has its own on/off button (saved in localStorage).
  const MUSIC_KEY = "portf-music";
  let musicOn = localStorage.getItem(MUSIC_KEY) !== "off";
  let music = null;   // { bus, step, next, timer } while playing
  const BAR = 8;      // seconds per chord
  // Dmaj9 -> Bm9 -> Gmaj9 -> A6/9 (Hz)
  const CHORDS = [
    [146.83, 220.0, 277.18, 329.63, 369.99],
    [123.47, 185.0, 220.0, 277.18, 293.66],
    [98.0, 196.0, 246.94, 293.66, 369.99],
    [110.0, 220.0, 277.18, 329.63, 369.99],
  ];
  const CHIMES = [587.33, 659.25, 739.99, 880.0, 987.77, 1108.73, 1174.66]; // D major, high

  // Synthetic hall reverb: decaying stereo noise, so no impulse file is needed.
  function reverbIR(secs) {
    const len = Math.floor(ctx.sampleRate * secs);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return buf;
  }

  function musicBus() {
    const input = ctx.createGain();
    const out = ctx.createGain();
    out.gain.value = 0.0001;
    // A slowly breathing low-pass keeps the pad soft and moving.
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1600;
    lp.Q.value = 0.3;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const depth = ctx.createGain();
    depth.gain.value = 500;
    lfo.connect(depth);
    depth.connect(lp.frequency);
    lfo.start();
    const verb = ctx.createConvolver();
    verb.buffer = reverbIR(4.5);
    const dry = ctx.createGain();
    dry.gain.value = 0.55;
    const wet = ctx.createGain();
    wet.gain.value = 0.75;
    input.connect(lp);
    lp.connect(dry);
    lp.connect(verb);
    verb.connect(wet);
    dry.connect(out);
    wet.connect(out);
    out.connect(ctx.destination);
    return { input, out, lfo };
  }

  function pad(bus, freq, t) {
    [-6, 6].forEach((cents) => {   // two detuned voices = a wide, chorused pad
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = freq;
      o.detune.value = cents;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.035, t + 2.5);
      g.gain.setValueAtTime(0.035, t + BAR - 1);
      g.gain.linearRampToValueAtTime(0.0001, t + BAR + 2.5);   // overlaps the next chord
      o.connect(g);
      g.connect(bus.input);
      o.start(t);
      o.stop(t + BAR + 2.6);
    });
  }

  function chime(bus, freq, t) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
    o.connect(g);
    g.connect(bus.input);
    o.start(t);
    o.stop(t + 3.1);
  }

  // Schedules one chord at a time, about a second ahead, so the loop never stacks up.
  function scheduleBar() {
    const m = music;
    if (!m) return;
    const t = Math.max(m.next, ctx.currentTime + 0.05);
    CHORDS[m.step % CHORDS.length].forEach((f) => pad(m.bus, f, t));
    const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      chime(m.bus, CHIMES[Math.floor(Math.random() * CHIMES.length)], t + 0.8 + Math.random() * (BAR - 1.5));
    }
    m.step++;
    m.next = t + BAR;
    m.timer = setTimeout(scheduleBar, Math.max(0, (m.next - ctx.currentTime - 1) * 1000));
  }

  function startMusic() {
    if (music || !booted || !enabled || !musicOn || document.hidden) return;
    if (!audio()) return;
    if (ctx.state === "suspended") ctx.resume();
    music = { bus: musicBus(), step: 0, next: ctx.currentTime + 0.1, timer: 0 };
    music.bus.out.gain.setTargetAtTime(1, ctx.currentTime, 1.5);   // fade in over a few seconds
    scheduleBar();
  }

  function stopMusic() {
    if (!music) return;
    const m = music;
    music = null;
    clearTimeout(m.timer);
    const t = ctx.currentTime;
    m.bus.out.gain.cancelScheduledValues(t);
    m.bus.out.gain.setValueAtTime(m.bus.out.gain.value, t);
    m.bus.out.gain.setTargetAtTime(0.0001, t, 0.35);   // quick fade out
    setTimeout(() => { m.bus.lfo.stop(); m.bus.out.disconnect(); }, 2500);
  }

  function play(name) {
    if (!enabled) return;
    if (!audio()) return;
    if (ctx.state === "suspended") ctx.resume();
    SOUNDS[name]();
  }

  // Browsers keep audio locked until the first click or key press. Open the device on that
  // first gesture and push one silent sample through it, so the next sound has no start-up lag.
  function unlock() {
    if (booted) return;
    booted = true;
    if (!audio()) return;
    ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    src.connect(ctx.destination);
    src.start(0);
    setTimeout(startMusic, 1200);   // let the start chime ring first
  }

  const MOVE_SEL = ".home-tile, .lu-tab, .lu-row, .nav a, .filter, .project, .card";
  const SELECT_SEL = "a, button, .home-tile, [role='button']";

  function onHover(e) {
    const el = e.target.closest && e.target.closest(MOVE_SEL);
    if (!el || el === lastEl) return;
    lastEl = el;
    const now = performance.now();
    if (now - lastHover < 40) return;
    lastHover = now;
    play("move");
  }

  // Press, not click: "click" only fires when the button is released, which feels late.
  function onPress(e) {
    if (e.type === "pointerdown" && e.button !== 0) return;
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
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
      if (enabled) { play("select"); startMusic(); } else stopMusic();
      document.dispatchEvent(new Event("portf-sound-change"));
    });
    document.body.appendChild(btn);
  }

  function musicButton() {
    const btn = document.createElement("button");
    btn.className = "sound-toggle music-toggle";
    btn.type = "button";
    const sync = () => {
      const on = musicOn && enabled;
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", on ? "Turn off background music" : "Turn on background music");
      btn.disabled = !enabled;   // all sound is muted: nothing to toggle
      btn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M9 17.5V6l10-2v11.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="6.5" cy="17.5" r="2.5" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.5" fill="currentColor"/>
        ${on ? "" : '<path d="M4 4l16 16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'}
      </svg>`;
    };
    sync();
    btn.addEventListener("click", () => {
      musicOn = !musicOn;
      localStorage.setItem(MUSIC_KEY, musicOn ? "on" : "off");
      sync();
      if (musicOn) { booted || unlock(); startMusic(); } else stopMusic();
    });
    document.addEventListener("portf-sound-change", sync);
    document.body.appendChild(btn);
  }

  // Start screen, console style. Browsers only allow audio after a click or key press, so this
  // screen turns the first press into the start sound. Shown once per tab session; scrolling
  // or swiping past it dismisses it quietly (that gesture cannot unlock audio).
  function startScreen() {
    if (sessionStorage.getItem("portf-started")) return;
    sessionStorage.setItem("portf-started", "1");
    const el = document.createElement("div");
    el.className = "ps-start";
    el.innerHTML = `<button type="button" class="ps-start-btn" aria-label="Enter the portfolio${enabled ? " with sound" : ""}">
        <span class="ps-start-logo" aria-hidden="true">Y_</span>
        <span class="ps-start-name">ysnbs</span>
        <span class="ps-start-hint">Press any button to start</span>
      </button>`;
    document.body.appendChild(el);
    document.documentElement.classList.add("ps-start-on");
    const btn = el.querySelector("button");
    btn.focus({ preventScroll: true });
    let done = false;
    const close = (withSound) => {
      if (done) return;
      done = true;
      if (withSound) { unlock(); play("start"); }
      el.classList.add("is-out");
      document.documentElement.classList.remove("ps-start-on");
      setTimeout(() => el.remove(), 700);
      off();
    };
    const onKey = (e) => { if (e.key !== "Tab") { e.preventDefault(); close(true); } };
    const onPointer = () => close(true);
    const onQuiet = () => close(false);
    const off = () => {
      window.removeEventListener("keydown", onKey, true);
      el.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("wheel", onQuiet);
      window.removeEventListener("touchmove", onQuiet);
    };
    window.addEventListener("keydown", onKey, true);
    el.addEventListener("pointerdown", onPointer);
    window.addEventListener("wheel", onQuiet, { passive: true });
    window.addEventListener("touchmove", onQuiet, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    startScreen();
    toggleButton();
    musicButton();
    // Never play to a hidden tab; pick the music back up when the visitor returns.
    document.addEventListener("visibilitychange", () => (document.hidden ? stopMusic() : startMusic()));
    ["pointerdown", "keydown"].forEach((t) =>
      window.addEventListener(t, unlock, { once: true, passive: true }));
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.addEventListener("pointerover", onHover, { passive: true });
    }
    document.addEventListener("pointerdown", onPress, true);
    document.addEventListener("keydown", onPress, true);
    document.addEventListener("focusin", onFocus);
  });
})();
