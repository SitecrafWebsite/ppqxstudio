/* =========================================================
   PPQX Studio — bootstrap
   ========================================================= */
(function () {
  'use strict';

  const PPQX = window.PPQX;
  const hasGsap = Boolean(window.gsap && window.ScrollTrigger);

  // If the animation libraries failed to load, show a fully usable static page.
  if (!hasGsap) {
    document.body.classList.remove('is-loading');
    document.documentElement.classList.add('no-js');
    const loader = document.querySelector('.loader');
    if (loader) loader.remove();
    const dock = document.querySelector('.dock');
    if (dock) dock.style.transform = 'none';
    document.querySelectorAll('video[data-src]').forEach((v) => { v.src = v.dataset.src; });
    return;
  }

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && !PPQX.reducedMotion) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
    lenis.stop();
    lenis.on('scroll', (e) => {
      PPQX.velocity = e.velocity;
      ScrollTrigger.update();
    });
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  PPQX.lenis = lenis;

  /* ---------- Anchor links ---------- */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href');
    const target = id === '#top' ? document.body : document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(id === '#top' ? 0 : target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else target.scrollIntoView({ behavior: 'smooth' });
    if (id !== '#top') history.replaceState(null, '', id);
  });

  /* ---------- Header auto-hide ---------- */
  const header = document.querySelector('[data-header]');
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-hidden', y > lastY && y > window.innerHeight * 0.6);
    header.classList.toggle('is-scrolled', y > 60);
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Boot ---------- */
  gsap.set('.dock', { y: 140 });
  PPQX.initUI();
  PPQX.initScenes();
  PPQX.runIntro({
    // Unlock scrolling as soon as the page is visible, not when the last flourish ends.
    onInteractive: () => {
      if (lenis) lenis.start();
      ScrollTrigger.refresh();
    },
    onDone: () => ScrollTrigger.refresh(),
  });

  // Re-measure once all media has settled.
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
