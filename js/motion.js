/* Motion layer: masked reveals and section choreography.
   Runs after main.js and console.js (all deferred, DOMContentLoaded listeners fire in order),
   so rendered content already exists. main.js fades `.reveal` elements and the hero itself;
   this file only animates inner word spans and lede inner wrappers. */
(function () {
  if (!window.gsap) return;

  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isStatic = new URLSearchParams(location.search).has("static");
  const animate = !reduce && !isStatic && !!window.ScrollTrigger;

  const TITLE_SEL = ".section .section-title, .contact-title, .section .sub-title";
  const SKIP_INSIDE = "a, button, input, select, textarea, [tabindex], svg, code";

  // ---------- Masked split: wraps words in text nodes, keeps inline markup like <em> ----------
  function splitWords(el) {
    if (el.dataset.moSplit) return [];
    if (el.querySelector(SKIP_INSIDE)) return [];
    const text = el.textContent.replace(/\s+/g, " ").trim();
    if (!text) return [];
    el.setAttribute("aria-label", text);

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (!part.trim()) { frag.appendChild(document.createTextNode(" ")); return; }
        const mask = document.createElement("span");
        mask.className = "mo-mask";
        mask.setAttribute("aria-hidden", "true");
        const word = document.createElement("span");
        word.className = "mo-word";
        word.textContent = part;
        mask.appendChild(word);
        frag.appendChild(mask);
      });
      node.parentNode.replaceChild(frag, node);
    });
    el.dataset.moSplit = "true";
    return [...el.querySelectorAll(".mo-word")];
  }

  // ---------- Lede wrapper: animate an inner span so main.js keeps owning the <p> ----------
  function wrapInner(el) {
    if (el.querySelector(":scope > .mo-inner")) return el.querySelector(":scope > .mo-inner");
    const inner = document.createElement("span");
    inner.className = "mo-inner";
    while (el.firstChild) inner.appendChild(el.firstChild);
    el.appendChild(inner);
    return inner;
  }

  function ledeFor(title) {
    const head = title.closest(".section-head");
    if (head) return head.querySelector(".section-lede");
    const next = title.nextElementSibling;
    return next && next.classList.contains("section-lede") ? next : null;
  }

  // ---------- Scroll progress bar ----------
  function progressBar() {
    const bar = document.createElement("div");
    bar.className = "mo-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    gsap.to(bar, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 }
    });
  }

  function init() {
    if (!animate) return; // reduced motion / ?static: nothing hidden

    gsap.registerPlugin(ScrollTrigger);
    root.classList.add("motion-on");

    document.querySelectorAll(TITLE_SEL).forEach((title) => {
      const words = splitWords(title);
      const lede = ledeFor(title);
      const inner = lede ? wrapInner(lede) : null;

      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "expo.out" }
      });
      if (words.length) {
        gsap.set(words, { yPercent: 110 });
        tl.to(words, { yPercent: 0, duration: 0.8, ease: "power3.out", stagger: 0.035 }, 0);
      }
      if (inner) {
        gsap.set(inner, { opacity: 0, y: 14 });
        tl.to(inner, { opacity: 1, y: 0, duration: 0.7 }, words.length ? 0.1 + Math.min(words.length, 8) * 0.035 : 0.1);
      }

      ScrollTrigger.create({
        trigger: title,
        start: "top 82%",
        once: true,
        onEnter: () => tl.play()
      });
    });

    progressBar();
    ScrollTrigger.refresh();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
