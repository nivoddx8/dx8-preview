// DX8 homepage: studio-lit architectural 8. People and systems lock, verify, then tilt into infinity.
import * as THREE from './vendor/three.module.min.js';

const canvas = document.querySelector('[data-field]');
const stage = document.querySelector('[data-hero-stage]');
const copy = document.querySelector('[data-hero-copy]');
if (canvas && stage) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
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
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x07090f, 12, 28);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.HemisphereLight(0xf7f4ee, 0x152033, 1.15));
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(9, 16, 16), new THREE.MeshBasicMaterial({color: 0xe7eef8, side: THREE.BackSide})));
  const softL = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.6, 0.2), new THREE.MeshBasicMaterial({color: 0xffffff}));
  softL.position.set(-4.4, 2.4, 3.2);
  envScene.add(softL);
  const softR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 0.2), new THREE.MeshBasicMaterial({color: 0xb7f0dc}));
  softR.position.set(4.6, 1.1, -2.2);
  envScene.add(softR);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;

  scene.add(new THREE.AmbientLight(0x8ea0b8, 0.18));
  const key = new THREE.DirectionalLight(0xd5deee, 1.35);
  key.position.set(2.4, 4.2, 3.2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x3b82f6, 3.4);
  rim.position.set(-4.6, 1.2, 2.4);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xe5c27a, 2.6);
  fill.position.set(4.2, -1.6, 2.2);
  scene.add(fill);

  const titanium = new THREE.MeshStandardMaterial({color: 0x1e2636, metalness: 0.92, roughness: 0.2, envMapIntensity: 1.8});
  const obsidian = new THREE.MeshStandardMaterial({color: 0x171c24, metalness: 0.82, roughness: 0.26, envMapIntensity: 1.15});
  const glass = new THREE.MeshPhysicalMaterial({color: 0x3d6bff, metalness: 0.04, roughness: 0.06, transmission: 0.78, thickness: 0.55, transparent: true, opacity: 0.9, envMapIntensity: 1.5});
  const gold = new THREE.MeshStandardMaterial({color: 0xe6c57a, metalness: 0.9, roughness: 0.18, envMapIntensity: 1.25, emissive: 0x3a2a08, emissiveIntensity: 0.15});
  const sapphire = new THREE.MeshStandardMaterial({color: 0x2455f5, metalness: 0.35, roughness: 0.16, emissive: 0x163a9a, emissiveIntensity: 0.55});
  const mint = new THREE.MeshStandardMaterial({color: 0xa9e8d3, metalness: 0.28, roughness: 0.2, emissive: 0x1d5a46, emissiveIntensity: 0.35});

  const makeChamber = () => {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.28, 22, 80), titanium);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.028, 10, 72), obsidian);
    const inlay = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.05, 12, 64), glass);
    const cad = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.01, 8, 64), new THREE.MeshBasicMaterial({color: 0x8ea4c4, transparent: true, opacity: 0.4}));
    g.add(shell, rim, inlay, cad);
    return g;
  };

  const figure = new THREE.Group();
  const upper = makeChamber();
  const lower = makeChamber();
  const nexus = new THREE.Group();
  const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), sapphire);
  const gate = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 12, 48), gold);
  const reticle = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.012, 8, 48), new THREE.MeshBasicMaterial({color: 0xa9e8d3, transparent: true, opacity: 0.2}));
  nexus.add(prism, gate, reticle);
  figure.add(upper, lower, nexus);
  scene.add(figure);

  const pathPoint = (t, out = new THREE.Vector3()) => {
    const s = Math.sin(t);
    const c = Math.cos(t);
    const d = 1 + s * s;
    // Vertical 8: people above, systems below, crossing at the nexus.
    return out.set((1.05 * s * c) / d * 1.15, (1.05 * c) / d * 1.55, 0);
  };

  const shards = [];
  for (let i = 0; i < 10; i++) {
    const shard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.04), i % 2 ? gold : sapphire);
    scene.add(shard);
    shards.push(shard);
  }

  const pulses = [];
  for (let i = 0; i < 5; i++) {
    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), mint.clone());
    scene.add(pulse);
    pulses.push(pulse);
  }

  const grid = new THREE.GridHelper(16, 22, 0x3a4d6c, 0x141b28);
  grid.position.y = -2.55;
  scene.add(grid);

  const state = {progress: 0, mx: 0, my: 0, visible: true};
  const hud = stage.querySelector('.hero-hud');
  const hudStage = stage.querySelector('[data-hud-stage]');
  const hudOffset = stage.querySelector('[data-hud-offset]');
  const chapters = [...stage.querySelectorAll('[data-chapter]')];
  const tmp = new THREE.Vector3();

  const place = () => {
    const m = mobile();
    figure.position.set(0, m ? 0.08 : 0.02, 0);
    figure.scale.setScalar(m ? 0.62 : 0.74);
    grid.position.y = m ? -2.35 : -2.2;
  };

  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    place();
  };
  size();
  addEventListener('resize', size, {passive: true});

  const fadeCopy = () => {
    if (!copy) return;
    const startPx = innerHeight * 0.04;
    const endPx = innerHeight * 0.22;
    const p = Math.max(0, Math.min(1, (scrollY - startPx) / Math.max(1, endPx - startPx)));
    copy.style.opacity = String(1 - p);
    copy.style.transform = `translateY(${(-64 * p).toFixed(1)}px)`;
    if (hud) hud.style.opacity = p >= 1 ? '1' : '0';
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
    const separate = p < 0.25 ? 1 : p < 0.5 ? 1 - ease((p - 0.25) / 0.25) : 0;
    const gap = 1.2 * separate;
    upper.position.set(0, 1.05 + gap * 0.5, 0);
    lower.position.set(0, -1.05 - gap * 0.5, 0);

    const verify = p >= 0.5 && p < 0.75 ? (p - 0.5) / 0.25 : p >= 0.75 ? 1 : 0;
    const tilt = p < 0.75 ? 0 : ease((p - 0.75) / 0.25);
    figure.rotation.z = tilt * (Math.PI / 2);
    const sweep = Math.sin(p * Math.PI);
    figure.rotation.y = 0.24 + sweep * 0.38 + (fine ? state.mx * 0.08 : 0);
    figure.rotation.x = 0.08 + sweep * 0.16 + (fine ? state.my * 0.04 : 0);
    const baseScale = mobile() ? 0.52 : 0.68;
    figure.scale.setScalar(baseScale * (1 - tilt * 0.1));
    const glide = p <= 0.04 ? 0 : p >= 0.22 ? 1 : ease((p - 0.04) / 0.18);
    figure.position.x = mobile() ? 0 : 2.85 * (1 - glide);
    figure.position.y = mobile() ? 0.45 : 0.28;
    prism.rotation.y = t * 0.6;
    gate.rotation.z = t * 0.35;
    reticle.material.opacity = 0.15 + verify * 0.7;
    prism.material.emissiveIntensity = 0.35 + verify * 0.8 + (separate < 0.05 ? 0.25 : 0);

    shards.forEach((shard, i) => {
      const orbit = t * 0.35 + i * 0.62;
      const loose = new THREE.Vector3(Math.cos(orbit) * (1.7 + (i % 3) * 0.18), 1.15 + gap * 0.5 + Math.sin(orbit * 1.3) * 0.45, Math.sin(orbit) * 0.55);
      pathPoint((i / shards.length) * Math.PI * 2, tmp);
      const locked = tmp.clone().applyEuler(figure.rotation).add(figure.position);
      const snap = 1 - separate;
      shard.position.lerpVectors(loose, locked, snap);
      shard.rotation.set(orbit, orbit * 0.4, 0);
      shard.visible = p < 0.78;
    });

    pulses.forEach((pulse, i) => {
      const u = (t * (0.18 + verify * 0.55) + i / pulses.length) % 1;
      pathPoint(u * Math.PI * 2, tmp);
      tmp.applyEuler(figure.rotation);
      tmp.add(figure.position);
      pulse.position.copy(tmp);
      const crossing = Math.abs(tmp.y - figure.position.y) < 0.22 && Math.abs(tmp.x - figure.position.x) < 0.28;
      pulse.material.emissiveIntensity = crossing && verify > 0.2 ? 1.2 : 0.35;
      pulse.material.color.set(crossing && verify > 0.2 ? 0x7dffc2 : 0xa9e8d3);
      pulse.visible = verify > 0.05;
    });

    const orbit = tilt * 0.42;
    const dist = (mobile() ? 10.8 : 9.8) + tilt * 0.15;
    camera.position.set(Math.sin(orbit) * dist + (fine ? state.mx * 0.15 : 0), 0.08, Math.cos(orbit) * dist);
    camera.lookAt(0, 0.02, 0);

    const beat = Math.min(3, Math.floor(p * 4));
    const readouts = [
      `01 / 04 · SEPARATED · ${gap.toFixed(2)}m GAP`,
      '02 / 04 · LOCKED · DX8 NEXUS',
      '03 / 04 · VERIFYING · ANSWER KEY',
      '04 / 04 · INFINITY · DATAXLR8',
    ];
    if (hudStage) hudStage.textContent = readouts[beat];
    if (hudOffset) hudOffset.textContent = '';
    chapters.forEach((el, i) => el.classList.toggle('on', i === beat));

    if (state.visible) renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  tick();
}
