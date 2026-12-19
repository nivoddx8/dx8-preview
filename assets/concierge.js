/* DX8 concierge widget. No dependencies, no build step. Nothing is fetched until the visitor acts
   (one exception: /contact/?q=... sends that question once). The Worker (/api/chat, /api/lead,
   /api/config) is in sites/dx8/_worker. */
(() => {
  'use strict';
  const d = document;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CHIPS = ['What does it cost?', 'What happens when I miss a call?', 'What can you show today?', 'How do I start?'];
  const HELLO = 'Hello. I am the DX8 concierge, an AI assistant. Ask about services, prices or how a job would work.';
  const DOWN = 'The concierge is not available right now. Please use the contact form.';
  const MAX = 12;
  // Messages for the error codes /api/lead returns.
  const ERR = {name: 'Please check your name.', email: 'Please check your email address.', need: 'Please say what you need in 10 to 1000 characters.',
    verify: 'The security check did not pass. Please try again.', server: 'That did not send. Please email us or book a call.'};
  let seq = 0, cfg, script, dlg, dlgChat, opener;

  // h('tag', {prop or attribute}, ...children)
  const h = (tag, attrs, ...kids) => {
    const e = d.createElement(tag);
    for (const k in attrs) if (k in e) e[k] = attrs[k]; else e.setAttribute(k, attrs[k]);
    e.append(...kids.filter(k => k != null));
    return e;
  };
  const link = l => (/^(\/|https:\/\/)/.test(l.href) ? h('a', l.href[0] === '/' ? {href: l.href} : {href: l.href, target: '_blank', rel: 'noopener'}, l.label) : null);

  const config = () => cfg || (cfg = fetch('/dx8-preview/api/config').then(r => (r.ok ? r.json() : Promise.reject())).catch(e => { cfg = 0; throw e; }));
  // Loads Turnstile once, on first need, and draws the check into slot.
  const turnstile = (slot, done) => config().then(c => {
    script = script || new Promise((ok, no) => d.head.append(h('script', {src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', async: true, onload: ok, onerror: no})));
    return script.then(() => window.turnstile.render(slot, {sitekey: c.turnstileSiteKey, theme: 'dark', callback: done}));
  });

  function chat(panel, hello) {
    const id = `c-in-${++seq}`, msgs = [];
    let replies = 0, busy = 0, lead, book;
    const log = h('div', {className: 'c-log', tabIndex: 0, role: 'log', 'aria-live': 'polite', 'aria-label': 'Chat with the DX8 concierge, an AI assistant'});
    const chips = h('ul', {className: 'c-suggest', 'aria-label': 'Suggested questions'});
    const input = h('input', {id, type: 'text', maxLength: 500, autocomplete: 'off', enterKeyHint: 'send', placeholder: 'Ask a question'});
    const form = h('form', {className: 'c-form'}, h('label', {className: 'sr-only', htmlFor: id}, 'Your question for the DX8 concierge'), input, h('button', {type: 'submit', 'aria-label': 'Send'}, '→'));
    if (calm) log.style.scrollBehavior = 'auto';

    const add = (cls, text, links) => {
      const m = h('div', {className: `c-msg ${cls}`}, h('span', {className: 'sr-only'}, cls === 'me' ? 'You: ' : 'DX8 AI assistant: '), text);
      if (links && links.length) m.append(h('div', {className: 'c-links'}, ...links.map(link)));
      log.append(m);
      log.scrollTop = log.scrollHeight;
      return m;
    };
    const note = (text, links) => add('note-msg', text, links);
    const bookLinks = () => (book ? [book] : [{href: '/dx8-preview/contact/', label: 'Contact'}]);

    async function send(text) {
      text = (text || '').trim().slice(0, 500);
      if (!text || busy) return;
      if (replies >= MAX) return void note('That is the limit for this chat. Book a call, or leave your details and a person will reply.', bookLinks());
      busy = 1;
      chips.querySelectorAll('[data-q]').forEach(b => b.parentNode.remove());
      add('me', text);
      msgs.push({role: 'user', content: text});
      const dots = h('div', {className: 'c-msg bot c-typing', 'aria-hidden': 'true'}, h('i'), h('i'), h('i'));
      log.append(dots);
      log.scrollTop = log.scrollHeight;
      try {
        const r = await fetch('/dx8-preview/api/chat', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({messages: msgs.slice(-24)})});
        dots.remove();
        if (r.status === 429) note('Too many messages. Please wait a minute and try again.');
        else if (!r.ok) throw 0;
        else {
          const a = await r.json();
          book = (a.links || []).find(l => /^https:/.test(l.href)) || book;
          add('bot', a.reply, a.links);
          msgs.push({role: 'assistant', content: a.reply});
          replies++;
          if (a.capture) showLead();
        }
      } catch (e) {
        dots.remove();
        note(DOWN, [{href: '/dx8-preview/contact/#message', label: 'Contact form'}]);
      }
      busy = 0;
    }

    function showLead(focus) {
      if (!lead) {
        const field = (name, label, el) => h('div', {}, h('label', {htmlFor: `${id}-${name}`}, label), Object.assign(el, {id: `${id}-${name}`, name, required: true}));
        const longest = msgs.filter(m => m.role === 'user').map(m => m.content).sort((a, b) => b.length - a.length)[0] || '';
        const err = h('p', {className: 'err', role: 'alert', hidden: true});
        const slot = h('div', {className: 'ts'});
        const submit = h('button', {className: 'button', type: 'submit'}, 'Send to the team');
        let token = '';
        lead = h('form', {className: 'c-lead', noValidate: true, 'aria-label': 'Leave your details'},
          h('strong', {}, 'Leave your details and a person will reply by email.'),
          field('name', 'Your name', h('input', {autocomplete: 'name', maxLength: 80})),
          field('email', 'Email', h('input', {type: 'email', autocomplete: 'email', maxLength: 120})),
          field('need', 'What do you need?', h('textarea', {rows: 3, maxLength: 1000, value: longest.length > 19 ? longest : ''})),
          slot, err, submit);
        const fail = (text, el) => { err.textContent = text; err.hidden = false; if (el) el.focus(); };
        turnstile(slot, t => { token = t; }).catch(() => fail('The security check did not load. Please use the contact form instead.'));
        lead.addEventListener('submit', async ev => {
          ev.preventDefault();
          const f = lead.elements, name = f.name.value.trim(), email = f.email.value.trim(), need = f.need.value.trim();
          if (name.length < 2) return fail('Please enter your name.', f.name);
          if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Please enter a valid email address.', f.email);
          if (need.length < 10) return fail('Please say what you need, in a sentence or two.', f.need);
          if (!token) return fail('Please complete the security check.');
          err.hidden = submit.disabled = true;
          const transcript = msgs.map(m => `${m.role === 'user' ? 'Visitor' : 'Concierge'}: ${m.content}`).join('\n').slice(-4000);
          let r, a = {};
          try {
            r = await fetch('/dx8-preview/api/lead', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({name, email, need, transcript, page: location.pathname, turnstileToken: token})});
            a = await r.json().catch(() => ({}));
          } catch (e) { /* handled below */ }
          if (r && r.ok && a.ok) {
            const c = await config().catch(() => ({}));
            book = book || (c.bookUrl && {href: c.bookUrl, label: 'Book a free AI check'});
            lead.remove();
            lead = 1; // sent: do not offer the form again
            const m = note(a.dryRun ? 'Test mode. This copy of the site is in test mode, so nothing was sent. To reach the team, book a call.'
              : 'Thank you. Your details are with the team. A person will reply by email.', bookLinks());
            m.tabIndex = -1;
            return void m.focus();
          }
          submit.disabled = false;
          token = '';
          if (window.turnstile) window.turnstile.reset(slot);
          fail(r && r.status === 429 ? 'Too many tries. Please wait a minute.' : ERR[a.error] || 'That did not send. Please use the contact form or email us.');
        });
        log.append(lead);
      }
      if (lead === 1) return;
      log.scrollTop = log.scrollHeight;
      if (focus) lead.elements.name.focus();
    }

    CHIPS.forEach(q => chips.append(h('li', {}, h('button', {type: 'button', 'data-q': q}, q))));
    chips.append(h('li', {}, h('button', {type: 'button'}, 'Leave my details')));
    chips.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (b) b.dataset.q ? send(b.dataset.q) : showLead(1);
    });
    form.addEventListener('submit', ev => { ev.preventDefault(); send(input.value); input.value = ''; });
    add('bot', hello || HELLO);
    panel.append(log, chips, form, h('p', {className: 'c-foot'}, 'AI assistant. It answers from this website and can be wrong. ', h('a', {href: '/dx8-preview/privacy/'}, 'Privacy')));
    return {send, input, panel};
  }

  const inline = [...d.querySelectorAll('[data-concierge="inline"]')].map(panel => {
    const fixed = panel.querySelector('[data-c-static]');
    const p = fixed && fixed.querySelector('p');
    if (fixed) fixed.remove();
    return chat(panel, p && p.textContent);
  });

  // Opens the chat: an inline panel that is on screen, or else the dialog. q is sent as the first question.
  function open(q, from) {
    let c = inline.find(x => { const r = x.panel.getBoundingClientRect(); return r.bottom > 80 && r.top < innerHeight - 80; });
    if (c) c.panel.scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'nearest'});
    else {
      if (!dlg) {
        const close = h('button', {className: 'c-close', type: 'button', 'aria-label': 'Close chat'}, '×');
        const panel = h('section', {className: 'concierge'}, h('div', {className: 'c-head'}, h('span', {className: 'dot', 'aria-hidden': 'true'}),
          h('div', {}, h('strong', {}, 'DX8 concierge'), h('br'), h('span', {}, 'AI assistant. Answers from this website.')), close));
        dlg = h('dialog', {className: 'c-dialog', 'aria-label': 'DX8 concierge, an AI assistant'}, panel);
        dlgChat = chat(panel);
        close.onclick = () => dlg.close();
        dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });
        dlg.addEventListener('close', () => { if (opener && opener.focus) opener.focus(); });
        d.body.append(dlg);
      }
      opener = from;
      if (!dlg.open) dlg.showModal();
      c = dlgChat;
    }
    c.input.focus({preventScroll: true});
    if (q) c.send(q);
  }

  if (window.HTMLDialogElement) {
    d.addEventListener('click', ev => {
      const t = ev.target.closest && ev.target.closest('[data-concierge-open],[data-concierge-q]');
      if (!t) return;
      ev.preventDefault();
      open(t.getAttribute('data-concierge-q'), t);
    });
    d.addEventListener('submit', ev => {
      const f = ev.target;
      if (!f.matches('[data-concierge-ask]')) return;
      ev.preventDefault();
      const field = f.elements.q, q = field.value.trim();
      field.value = '';
      open(q, field);
    });
  }

  // /contact/?q=... (the hero ask bar without JavaScript, or a shared link): ask it once in the inline panel.
  const query = new URLSearchParams(location.search);
  const asked = query.get('q');
  if (asked && asked.trim() && inline[0]) {
    history.replaceState(null, '', location.pathname + location.hash);
    inline[0].panel.scrollIntoView({block: 'nearest'});
    inline[0].input.focus({preventScroll: true});
    inline[0].send(asked.slice(0, 300));
  }

  // The no-JavaScript fallback form keeps its normal post. Turnstile is added when the form is first used.
  const fallback = d.querySelector('[data-lead-form]');
  const slot = fallback && fallback.querySelector('[data-turnstile-slot]');
  if (slot) fallback.addEventListener('focusin', () => { turnstile(slot).catch(() => {}); }, {once: true});
  // A refused post comes back as /contact/?error=<code>#message: say why, above the send button.
  const code = fallback && query.get('error');
  if (code) (slot || fallback.lastElementChild).before(h('p', {className: 'err', role: 'alert'}, ERR[code] || ERR.server));
})();
