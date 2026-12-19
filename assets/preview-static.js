/* Preview-only shim for the static GitHub Pages copy. The concierge and contact form
   normally talk to the Cloudflare Worker (/api/*), which does not exist on static hosting.
   Answer those calls locally so the page falls back gracefully with no failed requests. */
(() => {
  const realFetch = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json'}});
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    let path = url;
    try { path = new URL(url, location.href).pathname; } catch (e) {}
    if (/\/api\/(config|chat|lead)\/?$/.test(path)) {
      if (/\/api\/config\/?$/.test(path)) return Promise.resolve(json({error: 'preview'}, 503));
      if (/\/api\/chat\/?$/.test(path)) return Promise.resolve(json({reply: 'This is a preview copy of the DX8 website, so the AI concierge is not connected here. Please use the contact form to reach the team.', links: [{href: '/dx8-preview/contact/#message', label: 'Contact form'}]}));
      return Promise.resolve(json({ok: false, error: 'server'}, 503));
    }
    return realFetch(input, init);
  };
  document.addEventListener('submit', ev => {
    const f = ev.target;
    if (!f.matches || !f.matches('[data-lead-form]')) return;
    ev.preventDefault();
    let note = f.querySelector('[data-preview-note]');
    if (!note) {
      note = document.createElement('p');
      note.setAttribute('data-preview-note', '');
      note.setAttribute('role', 'status');
      note.className = 'err';
      f.append(note);
    }
    note.textContent = 'This is a preview copy of the DX8 website, so the form does not send from here.';
  }, true);
})();
