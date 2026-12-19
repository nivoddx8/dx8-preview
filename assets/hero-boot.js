// Load the homepage 3D stack after first paint so the headline can render immediately.
(() => {
  const load = src => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.defer = true;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
  const start = async () => {
    try {
      await load('/dx8-preview/assets/vendor/gsap.min.js');
      await load('/dx8-preview/assets/vendor/ScrollTrigger.min.js');
      await load('/dx8-preview/assets/vendor/lenis.min.js');
      await import('/dx8-preview/assets/hero3d.js?v=20261219k');
    } catch (err) {
      console.error(err);
    }
  };
  const kick = () => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => start(), {timeout: 900});
    else setTimeout(start, 200);
  };
  if (document.readyState === 'complete') kick();
  else addEventListener('load', kick, {once: true});
})();
