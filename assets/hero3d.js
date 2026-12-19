// DX8 homepage: the DataXLR8 diamond-ribbon 8, walked facet by facet.
import * as THREE from './vendor/three.module.min.js';

const canvas = document.querySelector('[data-field]');
const stage = document.querySelector('[data-hero-stage]');
const copy = document.querySelector('[data-hero-copy]');
const STEPS = [
  ['01', 'Clarity', 'One real bottleneck first, never a 60-page strategy deck.'],
  ['02', 'Your Tools', 'Built inside the software your team already uses.'],
  ['03', 'Speed', 'First working system in days, not quarters.'],
  ['04', 'Proof', 'Tested against your own real work and answer key.'],
  ['05', 'Control', 'Clean work runs automatically; edge cases pause for a person.'],
  ['06', 'Ownership', 'Your code, your data, your cloud. Zero lock-in.'],
  ['07', 'Honesty', 'Fixed scope, plain pricing, real engineers in Sydney.'],
  ['08', 'Compounding', 'Every workflow frees your team for higher-value work.'],
];

if (canvas && stage) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
}

function sampleRibbon() {
  const pts = [];
  const push = (x, y) => pts.push(new THREE.Vector3(x, -y, 0));
  const line = (x0, y0, x1, y1, n = 8) => {
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
    }
  };
  const quad = (x0, y0, x1, y1, x2, y2, n = 14) => {
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      push(u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2);
    }
  };
  push(66, 45);
  line(66, 45, 74, 37);
  quad(74, 37, 80, 31, 74, 25);
  line(74, 25, 57, 8);
  quad(57, 8, 51, 2, 45, 8);
  line(45, 8, 28, 25);
  quad(28, 25, 22, 31, 28, 37);
  line(28, 37, 74, 75);
  quad(74, 75, 80, 81, 74, 87);
  line(74, 87, 57, 104);
  quad(57, 104, 51, 110, 45, 104);
  line(45, 104, 28, 87);
  quad(28, 87, 22, 81, 28, 75);
  line(28, 75, 36, 67);
  const box = new THREE.Box3().setFromPoints(pts);
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const scale = 4.15 / Math.max(size.x, size.y);
  pts.forEach(p => p.sub(centre).multiplyScalar(scale));
  // Give the ribbon a shallow studio depth so the facets read as machined metal.
  pts.forEach((p, i) => { p.z = Math.sin((i / (pts.length - 1)) * Math.PI * 2) * 0.16; });
  return pts;
}

function curveFrom(points) {
  return new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.15);
}

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = () => innerWidth < 800;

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
  if (fine && window.Lenis) {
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

  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'high-performance'});
  renderer.setClearColor(0x07090f, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x07090f, 11, 26);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.HemisphereLight(0xf4f1ea, 0x121826, 1.05));
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(9, 16, 16), new THREE.MeshBasicMaterial({color: 0xdfe7f2, side: THREE.BackSide})));
  const softL = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.8, 0.2), new THREE.MeshBasicMaterial({color: 0xffffff}));
  softL.position.set(-4.2, 2.6, 3.4);
  envScene.add(softL);
  const softR = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 0.2), new THREE.MeshBasicMaterial({color: 0x9eb6ff}));
  softR.position.set(4.4, 0.8, -2.4);
  envScene.add(softR);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;

  scene.add(new THREE.AmbientLight(0x8ea0b8, 0.16));
  const key = new THREE.DirectionalLight(0xe7eef8, 1.45);
  key.position.set(2.6, 4.4, 3.4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x2455f5, 3.2);
  rim.position.set(-4.8, 1.1, 2.2);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xe5c27a, 2.2);
  fill.position.set(4.1, -1.8, 2.4);
  scene.add(fill);

  const metal = new THREE.MeshStandardMaterial({color: 0x1e2636, metalness: 0.92, roughness: 0.2, envMapIntensity: 1.8});
  const glass = new THREE.MeshPhysicalMaterial({color: 0x2455f5, metalness: 0.05, roughness: 0.08, transmission: 0.55, thickness: 0.4, transparent: true, opacity: 0.92, emissive: 0x163a9a, emissiveIntensity: 0.35, envMapIntensity: 1.4});
  const gold = new THREE.MeshStandardMaterial({color: 0xe5c27a, metalness: 0.88, roughness: 0.18, emissive: 0x6a4e16, emissiveIntensity: 0.2, envMapIntensity: 1.3});

  const samples = sampleRibbon();
  const figure = new THREE.Group();
  const segments = [];
  const per = Math.floor((samples.length - 1) / 8);
  for (let s = 0; s < 8; s++) {
    const slice = samples.slice(s * per, s === 7 ? samples.length : (s + 1) * per + 1);
    const curve = curveFrom(slice);
    const body = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.145, 14, false), metal.clone());
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.042, 10, false), glass.clone());
    const edge = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.158, 10, false), gold.clone());
    edge.material.transparent = true;
    edge.material.opacity = 0;
    const group = new THREE.Group();
    group.add(body, core, edge);
    figure.add(group);
    segments.push({group, body, core, edge, curve});
  }
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), new THREE.MeshStandardMaterial({color: 0xe5c27a, emissive: 0xe5c27a, emissiveIntensity: 1.4, metalness: 0.4, roughness: 0.2}));
  figure.add(pulse);
  scene.add(figure);

  const fullCurve = curveFrom(samples);
  const state = {progress: 0, mx: 0, my: 0, visible: true};
  const hud = stage.querySelector('.hero-hud');
  const hudStage = stage.querySelector('[data-hud-stage]');
  const dots = [...stage.querySelectorAll('[data-hud-dot]')];
  const chapters = [...stage.querySelectorAll('[data-chapter]')];

  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  size();
  addEventListener('resize', size, {passive: true});

  const fadeCopy = () => {
    if (!copy) return;
    const startPx = innerHeight * 0.04;
    const endPx = innerHeight * 0.2;
    const p = Math.max(0, Math.min(1, (scrollY - startPx) / Math.max(1, endPx - startPx)));
    copy.style.opacity = String(1 - p);
    copy.style.transform = `translateY(${(-64 * p).toFixed(1)}px)`;
    if (hud) hud.style.opacity = p >= 0.35 ? '1' : '0';
  };
  addEventListener('scroll', fadeCopy, {passive: true});
  fadeCopy();

  if (fine) {
    addEventListener('pointermove', e => {
      state.mx = e.clientX / innerWidth - 0.5;
      state.my = e.clientY / innerHeight - 0.5;
    }, {passive: true});
  }

  const bindScroll = () => {
    if (!wireMotion()) return;
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      ScrollTrigger.create({
        trigger: stage,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.28,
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

  new IntersectionObserver(es => { state.visible = es[0].isIntersecting; }, {threshold: 0.02}).observe(stage);
  document.documentElement.classList.add('webgl');

  const ease = t => t * t * (3 - 2 * t);
  const clock = new THREE.Clock();
  const tick = () => {
    const t = clock.getElapsedTime();
    const p = state.progress;
    const active = Math.min(7, Math.floor(p * 7.999));
    const glide = p <= 0.04 ? 0 : p >= 0.2 ? 1 : ease((p - 0.04) / 0.16);
    figure.position.x = mobile() ? 0 : 3.05 * (1 - glide);
    figure.position.y = mobile() ? 0.42 : 0.06;
    figure.scale.setScalar(mobile() ? 0.54 : 0.66);
    figure.rotation.y = 0.28 + Math.sin(p * Math.PI) * 0.34 + (fine ? state.mx * 0.08 : 0);
    figure.rotation.x = 0.12 + Math.sin(p * Math.PI) * 0.14 + (fine ? state.my * 0.04 : 0);
    figure.rotation.z = Math.sin(p * Math.PI * 0.5) * 0.08;

    segments.forEach((seg, i) => {
      const on = i === active;
      const done = i < active;
      seg.body.material.color.set(on ? 0x2a3548 : done ? 0x1a2230 : 0x141b28);
      seg.body.material.emissive.set(on ? 0x1a2744 : 0x000000);
      seg.body.material.emissiveIntensity = on ? 0.35 : 0;
      seg.core.material.emissiveIntensity = on ? 1.15 : done ? 0.45 : 0.12;
      seg.core.material.opacity = on ? 1 : done ? 0.85 : 0.45;
      seg.edge.material.opacity = on ? 0.85 : 0;
      seg.edge.material.emissiveIntensity = on ? 0.7 : 0;
    });

    const u = Math.min(0.999, Math.max(0.001, p));
    pulse.position.copy(fullCurve.getPointAt(u));
    pulse.scale.setScalar(1 + Math.sin(t * 4) * 0.08);

    const facet = active / 7;
    const orbit = -0.42 + facet * 0.84;
    const dist = mobile() ? 9.6 : 8.8;
    camera.position.set(Math.sin(orbit) * dist + (fine ? state.mx * 0.18 : 0), 0.15 + Math.sin(facet * Math.PI) * 0.25, Math.cos(orbit) * dist);
    camera.lookAt(figure.position.x * 0.15, figure.position.y * 0.2, 0);

    const step = STEPS[active];
    if (hudStage) hudStage.textContent = `${step[0]} / 08`;
    dots.forEach((dot, i) => dot.classList.toggle('on', i <= active));
    chapters.forEach((el, i) => el.classList.toggle('on', i === active));

    if (state.visible) renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  tick();
}
