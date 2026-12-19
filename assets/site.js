// DX8 site motion (DAT-3112). No dependencies. Everything here is an enhancement: the pages read in full
// without this file, and every effect is skipped or made static under prefers-reduced-motion.
(() => {
  const d = document;
  const $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = (fn, opts) => new IntersectionObserver(es => es.forEach(fn), opts);

  // Header gains a hairline once the page has moved.
  const header = d.querySelector('.site-header');
  if (header) {
    const mark = () => header.classList.toggle('scrolled', scrollY > 8);
    addEventListener('scroll', mark, {passive: true});
    mark();
  }

  // Mobile menu: Escape and link taps close it.
  const menu = d.querySelector('details.menu');
  if (menu) {
    menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
  }

  // Reveal once on entering view.
  const reveal = io(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
  }, {rootMargin: '0px 0px -8% 0px', threshold: 0.08});
  $$('[data-reveal]').forEach(el => reveal.observe(el));

  // Looping illustrations: each mock screen replays its sequence while it is on screen.
  const timers = new WeakMap();
  const play = el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); };
  const loops = io(e => {
    const el = e.target;
    clearInterval(timers.get(el));
    if (!e.isIntersecting) return;
    el.classList.add('in');
    if (!still) timers.set(el, setInterval(() => { if (!d.hidden) play(el); }, 9000));
  }, {threshold: 0.35});
  $$('.visual.play').forEach(el => loops.observe(el));

  // Answer-key illustration: rows flip to a checked state, exceptions go to a person.
  const keyPanel = d.querySelector('[data-answer-key]');
  if (keyPanel) {
    const rows = $$('[data-key-row]', keyPanel);
    const outcomes = ['Checked', 'Checked', 'Sent to a person', 'Checked', 'Sent to a person'];
    const run = () => {
      rows.forEach((row, i) => {
        const state = row.querySelector('.key-state');
        row.classList.remove('pass', 'hold');
        if (state) state.textContent = 'Waiting';
        if (still) {
          row.classList.add(outcomes[i] === 'Checked' ? 'pass' : 'hold');
          if (state) state.textContent = outcomes[i];
          return;
        }
        setTimeout(() => {
          row.classList.add(outcomes[i] === 'Checked' ? 'pass' : 'hold');
          if (state) state.textContent = outcomes[i];
        }, 420 * (i + 1));
      });
    };
    io(e => { if (e.isIntersecting) run(); }, {threshold: 0.35}).observe(keyPanel);
    if (still) run();
  }

  // Pause endless animations (loop signal, marquee) when their section is off screen.
  const pauser = io(e => e.target.classList.toggle('paused', !e.isIntersecting));
  $$('.hero, .cta, .marquee').forEach(el => pauser.observe(el));

  // Pinned demo: the caption nearest the middle of the screen sets how far the conversation has run.
  const demo = d.querySelector('[data-demo]');
  if (demo) {
    const parts = $$('[data-at]', demo);
    const steps = $$('.demo-steps li', demo);
    const set = n => {
      parts.forEach(p => p.classList.toggle('on', +p.dataset.at <= n));
      steps.forEach(s => s.classList.toggle('on', +s.dataset.step === n));
    };
    set(1);
    // On narrow screens the phone is pinned over the top half, so the trigger line sits in the lower half.
    const narrow = matchMedia('(max-width: 860px)').matches;
    const watch = io(e => { if (e.isIntersecting) set(+e.target.dataset.step); }, {rootMargin: narrow ? '-78% 0px -20% 0px' : '-48% 0px -48% 0px'});
    steps.forEach(s => watch.observe(s));
  }

  // Statement: words light up with scroll. CSS does this where scroll-driven animation exists; this is the fallback.
  const statement = d.querySelector('.statement');
  if (statement && !still && !(window.CSS && CSS.supports('animation-timeline: view()'))) {
    const words = $$('.w', statement);
    statement.classList.add('fb');
    let queued = false;
    const paint = () => {
      queued = false;
      const r = statement.getBoundingClientRect(), vh = innerHeight;
      const p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      const lit = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('lit', i < lit));
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(paint); } }, {passive: true});
    paint();
  }

  // Soft glow that follows a mouse over cards.
  if (matchMedia('(hover: hover)').matches) {
    d.addEventListener('pointermove', e => {
      const c = e.target.closest && e.target.closest('.card, .price-card, .stack-card');
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`);
      c.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, {passive: true});
  }

})();
