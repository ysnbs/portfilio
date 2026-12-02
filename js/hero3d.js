// Neural-field hero: drifting nodes linked by proximity, parallax on pointer.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const canvas = document.getElementById("hero-canvas");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function supportsWebGL() {
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
}

if (canvas && supportsWebGL()) init();

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0b10, 0.055);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const isSmall = window.innerWidth < 760;
  const COUNT = isSmall ? 70 : 150;
  const LINK_DIST = 2.6;
  const MAX_LINKS = COUNT * 6;
  const bounds = new THREE.Vector3(14, 8, 6);

  const pos = new Float32Array(COUNT * 3);
  const vel = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const palette = [new THREE.Color(0x3b82f6), new THREE.Color(0x38bdf8), new THREE.Color(0xa78bfa), new THREE.Color(0x76b900)];
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * bounds.x * 2;
    pos[i * 3 + 1] = (Math.random() - 0.5) * bounds.y * 2;
    pos[i * 3 + 2] = (Math.random() - 0.5) * bounds.z * 2;
    vel[i * 3] = (Math.random() - 0.5) * 0.008;
    vel[i * 3 + 1] = (Math.random() - 0.5) * 0.008;
    vel[i * 3 + 2] = (Math.random() - 0.5) * 0.004;
    const c = Math.random() < 0.82 ? palette[Math.random() < 0.6 ? 0 : 1] : palette[2 + (Math.random() < 0.5 ? 0 : 1)];
    colors.set([c.r, c.g, c.b], i * 3);
  }

  // Points
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const sprite = makeSprite();
  const pMat = new THREE.PointsMaterial({ size: 0.22, map: sprite, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(pGeo, pMat);

  // Links
  const lPos = new Float32Array(MAX_LINKS * 6);
  const lCol = new Float32Array(MAX_LINKS * 6);
  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute("position", new THREE.BufferAttribute(lPos, 3).setUsage(THREE.DynamicDrawUsage));
  lGeo.setAttribute("color", new THREE.BufferAttribute(lCol, 3).setUsage(THREE.DynamicDrawUsage));
  const lMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const lines = new THREE.LineSegments(lGeo, lMat);

  // Pulses travelling along links ("signals")
  const group = new THREE.Group();
  group.add(points, lines);
  scene.add(group);

  const pointer = new THREE.Vector2(0, 0);
  const target = new THREE.Vector2(0, 0);
  window.addEventListener("pointermove", (e) => {
    target.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  }, { passive: true });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) last = performance.now(); });

  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  let last = performance.now(), t = 0;

  function step(now) {
    requestAnimationFrame(step);
    if (!visible || document.hidden) return;
    const dt = Math.min(now - last, 50) / 16.67;
    last = now; t += dt;

    if (!reduce) {
      for (let i = 0; i < COUNT; i++) {
        for (let a = 0; a < 3; a++) {
          const k = i * 3 + a;
          pos[k] += vel[k] * dt;
          const b = a === 0 ? bounds.x : a === 1 ? bounds.y : bounds.z;
          if (pos[k] > b || pos[k] < -b) vel[k] *= -1;
        }
      }
      pGeo.attributes.position.needsUpdate = true;
    }

    // rebuild links
    let n = 0;
    const pulse = (Math.sin(t * 0.02) + 1) * 0.5;
    for (let i = 0; i < COUNT && n < MAX_LINKS; i++) {
      tmpA.fromArray(pos, i * 3);
      for (let j = i + 1; j < COUNT && n < MAX_LINKS; j++) {
        tmpB.fromArray(pos, j * 3);
        const d = tmpA.distanceTo(tmpB);
        if (d < LINK_DIST) {
          const s = (1 - d / LINK_DIST);
          const glow = s * (0.55 + 0.45 * pulse * ((i + j) % 7 === 0 ? 1.6 : 0.6));
          lPos.set([tmpA.x, tmpA.y, tmpA.z, tmpB.x, tmpB.y, tmpB.z], n * 6);
          lCol.set([0.23 * glow, 0.51 * glow, 0.96 * glow, 0.22 * glow, 0.74 * glow, 0.97 * glow], n * 6);
          n++;
        }
      }
    }
    lGeo.setDrawRange(0, n * 2);
    lGeo.attributes.position.needsUpdate = true;
    lGeo.attributes.color.needsUpdate = true;

    pointer.lerp(target, 0.04);
    group.rotation.y = pointer.x * 0.25 + (reduce ? 0 : t * 0.0006);
    group.rotation.x = -pointer.y * 0.15;
    camera.position.y = -window.scrollY * 0.004;

    renderer.render(scene, camera);
  }
  requestAnimationFrame(step);
}

function makeSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.25, "rgba(255,255,255,.75)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
