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

  // Sticky mobile bar stays off the first screen so hero CTAs are not duplicated.
  const mobileBar = d.querySelector('.mobile-bar');
  if (mobileBar) {
    const stage = d.querySelector('[data-hero-stage]');
    const syncBar = () => {
      const pastHero = stage ? scrollY >= stage.offsetTop + stage.offsetHeight - innerHeight : scrollY >= 450;
      mobileBar.classList.toggle('is-on', pastHero);
    };
    addEventListener('scroll', syncBar, {passive: true});
    syncBar();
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

  // Answer-key illustration: tabs swap example rows. No pass rate is claimed.
  const keyPanel = d.querySelector('[data-answer-key]');
  if (keyPanel) {
    const sets = {
      gst: [['Stationery purchase', 'PASS'], ['Fuel purchase', 'PASS'], ['Unclear transfer', 'HUMAN REVIEW'], ['Known supplier', 'PASS'], ['Missing amount', 'HUMAN REVIEW']],
      call: [['Missed call logged', 'PASS'], ['Approved answer found', 'PASS'], ['Unknown question', 'HUMAN REVIEW'], ['Details collected', 'PASS'], ['Summary to the team', 'PASS']],
      docs: [['Email received', 'PASS'], ['Name and job found', 'PASS'], ['Amount missing', 'HUMAN REVIEW'], ['Record drafted', 'PASS'], ['Needs a person', 'HUMAN REVIEW']],
    };
    const list = keyPanel.querySelector('[data-key-rows]');
    const paint = key => {
      const rows = sets[key] || sets.gst;
      list.innerHTML = rows.map((row, i) => `<li data-key-row><span class="mono-label">0${i + 1}</span><b>${row[0]}</b><span class="key-state">Waiting</span></li>`).join('');
      $$('[data-key-row]', list).forEach((row, i) => {
        const state = row.querySelector('.key-state');
        const apply = () => {
          row.classList.add(rows[i][1] === 'PASS' ? 'pass' : 'hold');
          if (state) state.textContent = rows[i][1];
        };
        if (still) apply();
        else setTimeout(apply, 380 * (i + 1));
      });
    };
    $$('[data-key-tab]', keyPanel).forEach(btn => btn.addEventListener('click', () => {
      $$('[data-key-tab]', keyPanel).forEach(b => b.classList.toggle('on', b === btn));
      paint(btn.dataset.keyTab);
    }));
    io(e => { if (e.isIntersecting) paint('gst'); }, {threshold: 0.3}).observe(keyPanel);
    if (still) paint('gst');
  }

  // Pause endless animations (loop signal, marquee) when their section is off screen.
  const pauser = io(e => e.target.classList.toggle('paused', !e.isIntersecting));
  $$('.hero, .cta, .marquee').forEach(el => pauser.observe(el));

  // Missed-call phone: tap a step to advance the text-back illustration.
  const phoneDemo = d.querySelector('[data-phone-demo]');
  if (phoneDemo) {
    const paintPhone = n => {
      $$('[data-phone-at]', phoneDemo).forEach(el => el.classList.toggle('on', +el.dataset.phoneAt <= n));
      $$('[data-phone-step]', phoneDemo).forEach(btn => btn.classList.toggle('on', +btn.dataset.phoneStep === n));
    };
    paintPhone(1);
    $$('[data-phone-step]', phoneDemo).forEach(btn => btn.addEventListener('click', () => paintPhone(+btn.dataset.phoneStep)));
    phoneDemo.querySelector('.phone')?.addEventListener('click', () => {
      const on = phoneDemo.querySelector('[data-phone-step].on');
      paintPhone(Math.min(3, +(on?.dataset.phoneStep || 1) + 1));
    });
  }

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
