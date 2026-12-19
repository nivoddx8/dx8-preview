// DX8 homepage 3D loop engine. Procedural extruded mark, no model download.
import * as THREE from './vendor/three.module.min.js';

const canvas = document.querySelector('[data-field]');
const stage = document.querySelector('[data-hero-stage]');
const copy = document.querySelector('[data-hero-copy]');
if (canvas && stage) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
}

function samplePath(d, steps = 80) {
  const tokens = d.match(/[MmLlAaZz]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) || [];
  const pts = [];
  let i = 0, x = 0, y = 0, sx = 0, sy = 0;
  const num = () => Number(tokens[i++]);
  const push = (px, py) => pts.push(new THREE.Vector2(px, py));
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === 'M') { x = num(); y = num(); sx = x; sy = y; push(x, y); }
    else if (cmd === 'L') { x = num(); y = num(); push(x, y); }
    else if (cmd === 'A') {
      const rx = num(), ry = num(); num(); const large = num(), sweep = num();
      const x2 = num(), y2 = num();
      const arc = sampleArc(x, y, rx, ry, large, sweep, x2, y2, 18);
      for (const p of arc) push(p.x, p.y);
      x = x2; y = y2;
    } else if (cmd === 'Z' || cmd === 'z') { push(sx, sy); }
  }
  if (pts.length < 2) return pts;
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p.x, p.y, 0)), false, 'catmullrom', 0.05);
  return curve.getPoints(steps);
}

function sampleArc(x1, y1, rx, ry, large, sweep, x2, y2, n) {
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  let rx2 = rx * rx, ry2 = ry * ry;
  const lam = (dx * dx) / rx2 + (dy * dy) / ry2;
  if (lam > 1) { const s = Math.sqrt(lam); rx *= s; ry *= s; rx2 = rx * rx; ry2 = ry * ry; }
  const sign = large === sweep ? -1 : 1;
  const nume = rx2 * ry2 - rx2 * dy * dy - ry2 * dx * dx;
  const den = rx2 * dy * dy + ry2 * dx * dx;
  const c = sign * Math.sqrt(Math.max(0, nume / den));
  const cx = c * (rx * dy) / ry + (x1 + x2) / 2;
  const cy = c * -(ry * dx) / rx + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    let a = Math.acos(Math.min(1, Math.max(-1, dot / len)));
    if (ux * vy - uy * vx < 0) a = -a;
    return a;
  };
  const theta1 = ang(1, 0, (x1 - cx) / rx, (y1 - cy) / ry);
  let dtheta = ang((x1 - cx) / rx, (y1 - cy) / ry, (x2 - cx) / rx, (y2 - cy) / ry);
  if (!sweep && dtheta > 0) dtheta -= Math.PI * 2;
  if (sweep && dtheta < 0) dtheta += Math.PI * 2;
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = theta1 + dtheta * (i / n);
    out.push({x: cx + rx * Math.cos(t), y: cy + ry * Math.sin(t)});
  }
  return out;
}

function toScene(points) {
  return points.map(p => new THREE.Vector3((p.x - 50) / 26, -(p.y - 80) / 26, 0));
}

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = innerWidth < 800;
  let gsap = window.gsap;
  let ScrollTrigger = window.ScrollTrigger;
  const wireMotion = () => {
    gsap = window.gsap;
    ScrollTrigger = window.ScrollTrigger;
    if (!(gsap && ScrollTrigger)) return false;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ignoreMobileResize: true});
    return true;
  };
  wireMotion();

  let lenis = null;
  if (!reduce && fine && window.Lenis) {
    document.documentElement.style.scrollBehavior = 'auto';
    lenis = new window.Lenis({smoothWheel: true, syncTouch: false, autoRaf: false});
    if (gsap) {
      gsap.ticker.add(time => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
      lenis.on('scroll', ScrollTrigger.update);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  const renderer = new THREE.WebGLRenderer({canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance'});
  renderer.setClearColor(0x07111f, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x07111f, 9, 24);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);

  scene.add(new THREE.AmbientLight(0xb7c7ea, 0.42));
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(3.4, 4.6, 4.2);
  scene.add(key);
  const rimBlue = new THREE.DirectionalLight(0x2455f5, 2.6);
  rimBlue.position.set(-4.4, 1.2, 1.4);
  scene.add(rimBlue);
  const rimMint = new THREE.DirectionalLight(0xa9e8d3, 3.1);
  rimMint.position.set(3.2, -0.6, 2.2);
  scene.add(rimMint);

  const metal = new THREE.MeshStandardMaterial({
    color: 0x8ea0b8, metalness: 0.78, roughness: 0.28, emissive: 0x1a2c48, emissiveIntensity: 0.22,
  });
  const xMat = new THREE.MeshStandardMaterial({
    color: 0x3d6bff, metalness: 0.62, roughness: 0.24, emissive: 0x2455f5, emissiveIntensity: 0.45,
  });

  const loopPts = toScene(samplePath('M50 80L10 50L10 10L63.33 10A26.67 26.67 0 0 1 79.33 58L10 110A40 40 0 0 0 90 110Z', mobile ? 64 : 120));
  const loopCurve = new THREE.CatmullRomCurve3(loopPts, false, 'catmullrom', 0.08);
  const x1 = toScene(samplePath('M20.67 58L79.33 102', 12));
  const x2 = toScene(samplePath('M79.33 58L20.67 102', 12));

  const makeMark = () => {
    const g = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, mobile ? 64 : 140, 0.16, 10, false), metal);
    g.add(tube);
    for (const pts of [x1, x2]) {
      const curve = new THREE.CatmullRomCurve3(pts, false);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.13, 8, false), xMat));
    }
    return g;
  };

  const layers = [makeMark(), makeMark(), makeMark()];
  const root = new THREE.Group();
  layers.forEach(layer => root.add(layer));
  scene.add(root);

  const particleCount = mobile ? 14 : 36;
  const particles = [];
  const pGeo = new THREE.SphereGeometry(0.035, 8, 8);
  const pMat = new THREE.MeshBasicMaterial({color: 0xa9e8d3});
  for (let i = 0; i < particleCount; i++) {
    const m = new THREE.Mesh(pGeo, pMat);
    scene.add(m);
    particles.push({mesh: m, t: i / particleCount});
  }

  const grid = new THREE.GridHelper(16, 24, 0x2a4570, 0x132238);
  grid.position.y = -2.35;
  scene.add(grid);

  const labels = [...stage.querySelectorAll('[data-layer]')];
  const state = {progress: 0, mx: 0, my: 0, visible: true};
  const place = () => {
    const isMobile = innerWidth < 800;
    root.position.set(isMobile ? 0 : 1.55, isMobile ? -0.15 : -0.05, 0);
    root.scale.setScalar(isMobile ? 0.62 : 1);
    grid.position.x = isMobile ? 0 : 0.9;
  };

  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    place();
  };
  size();
  addEventListener('resize', size, {passive: true});

  const fadeCopy = () => {
    if (reduce || !copy) return;
    const startPx = innerHeight * 0.04;
    const endPx = innerHeight * 0.22;
    const p = Math.max(0, Math.min(1, (scrollY - startPx) / Math.max(1, endPx - startPx)));
    copy.style.opacity = String(1 - p);
    copy.style.transform = `translateY(${(-72 * p).toFixed(1)}px)`;
    const cue = stage.querySelector('.scroll-cue');
    const art = stage.querySelector('.loop-art');
    if (cue) cue.style.opacity = String(1 - p);
    if (art) art.style.opacity = String((reduce ? 0.9 : 0.18) * (1 - p));
  };
  addEventListener('scroll', fadeCopy, {passive: true});
  fadeCopy();

  if (!reduce) {
    addEventListener('pointermove', e => {
      state.mx = (e.clientX / innerWidth - 0.5);
      state.my = (e.clientY / innerHeight - 0.5);
    }, {passive: true});
  }

  const bindScroll = () => {
    if (!wireMotion() || reduce) return;
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      ScrollTrigger.create({
        trigger: stage,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.3,
        onUpdate: self => { state.progress = self.progress; },
      });
    });
    if (lenis) lenis.on('scroll', ScrollTrigger.update);
  };
  bindScroll();
  if (!window.gsap) {
    const t0 = performance.now();
    const wait = () => {
      if (window.gsap && window.ScrollTrigger) bindScroll();
      else if (performance.now() - t0 < 2500) requestAnimationFrame(wait);
    };
    requestAnimationFrame(wait);
  }

  const io = new IntersectionObserver(es => { state.visible = es[0].isIntersecting; }, {threshold: 0.02});
  io.observe(stage);
  document.documentElement.classList.add('webgl');

  const clock = new THREE.Clock();
  const tick = () => {
    const t = clock.getElapsedTime();
    const p = state.progress;
    const split = p < 0.28 ? 0 : p < 0.72 ? (p - 0.28) / 0.44 : Math.max(0, 1 - (p - 0.72) / 0.22);
    layers[0].position.z = -0.42 * split;
    layers[2].position.z = 0.42 * split;
    layers[1].position.z = 0;
    layers.forEach((layer, i) => { layer.rotation.z = (i - 1) * 0.08 * split; });

    if (!reduce) {
      root.rotation.y = -0.42 + p * 1.15 + (fine ? state.mx * 0.28 : 0) + Math.sin(t * 0.25) * 0.04;
      root.rotation.x = 0.18 + (fine ? state.my * 0.16 : 0) + p * 0.12;
      camera.position.set(
        (innerWidth < 800 ? 0 : 0.35) + Math.sin(p * Math.PI) * 0.55,
        0.25 + p * 0.2,
        (innerWidth < 800 ? 8.4 : 7.6) - p * 0.7,
      );
      camera.lookAt(root.position.x * 0.35, root.position.y * 0.15, 0);
      particles.forEach(pt => {
        pt.t = (pt.t + 0.0038) % 1;
        const pos = loopCurve.getPointAt(pt.t);
        pt.mesh.position.copy(pos).add(root.position);
        pt.mesh.position.z += layers[1].position.z;
      });
    } else {
      root.rotation.set(0.16, -0.38, 0);
      camera.position.set(innerWidth < 800 ? 0 : 0.4, 0.2, 6.9);
      camera.lookAt(root.position.x * 0.3, root.position.y * 0.1, 0);
    }

    labels.forEach(el => {
      const keyName = el.dataset.layer;
      let on = 0;
      if (keyName === 'problem') on = split > 0.25 && p < 0.72 ? 1 : 0;
      if (keyName === 'build') on = split > 0.45 && p < 0.72 ? 1 : 0;
      if (keyName === 'handover') on = split > 0.65 && p < 0.78 ? 1 : 0;
      if (keyName === 'tested') on = p > 0.82 ? 1 : 0;
      el.style.opacity = String(on);
    });

    if (state.visible || reduce) renderer.render(scene, camera);
    if (!reduce) requestAnimationFrame(tick);
  };
  tick();
}
