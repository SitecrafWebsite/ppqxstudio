/* =========================================================
   PPQX Studio — GSAP scroll scenes
   ========================================================= */
(function () {
  'use strict';

  const PPQX = (window.PPQX = window.PPQX || {});
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  /* ---------- Preloader → hero intro ---------- */
  PPQX.runIntro = function (onDone) {
    const loader = $('.loader');
    const count = $('[data-count]');
    const counter = { v: 0 };
    const ready = Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((r) => setTimeout(r, PPQX.reducedMotion ? 0 : 1700)),
    ]);

    // Wrap each hero line's text in a mask so it can rise into view.
    $$('.hl__in').forEach((el) => { el.innerHTML = `<span class="hl__mask">${el.innerHTML}</span>`; });
    gsap.set('.hl__mask', { yPercent: 115 });
    gsap.set('.chip', { scale: 0 });
    gsap.set(['.hero__top', '.hero__bottom > *', '.badge'], { autoAlpha: 0, y: 30 });

    gsap.to(counter, {
      v: 92, duration: 1.6, ease: 'power2.inOut',
      onUpdate: () => { count.textContent = Math.round(counter.v); },
    });

    ready.then(() => {
      const tl = gsap.timeline({ onComplete: onDone });
      tl.to(counter, { v: 100, duration: 0.3, onUpdate: () => { count.textContent = Math.round(counter.v); } })
        .to('.loader__inner', { y: -40, autoAlpha: 0, duration: 0.5, ease: 'power3.in' })
        .to('.loader__panel--coral', { yPercent: -100, duration: 0.8, ease: 'power4.inOut' }, '-=0.15')
        .to('.loader__panel--teal', { yPercent: -100, duration: 0.8, ease: 'power4.inOut' }, '-=0.62')
        .set(loader, { background: 'transparent' })
        .to('.loader__panel--coral', { yPercent: -200, duration: 0.9, ease: 'power4.inOut' }, '+=0.05')
        .to('.loader__panel--teal', { yPercent: -200, duration: 0.9, ease: 'power4.inOut' }, '-=0.8')
        .add(() => document.body.classList.remove('is-loading'), '-=0.6')
        .to('.hl__mask', { yPercent: 0, duration: 1.3, stagger: 0.12, ease: 'expo.out' }, '-=0.55')
        .to('.chip', { scale: 1, duration: 1.2, stagger: 0.15, ease: 'elastic.out(1, 0.6)' }, '-=1.1')
        .to(['.hero__top', '.hero__bottom > *', '.badge'], { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1, ease: 'power3.out' }, '-=1')
        .to('.dock', { y: 0, duration: 1, ease: 'expo.out' }, '-=0.9')
        .set(loader, { display: 'none' });
    });
  };

  /* ---------- Masked line reveals for headings ---------- */
  function splitHeadings() {
    if (!window.SplitText) return;
    $$('[data-split]').forEach((el) => {
      SplitText.create(el, {
        type: 'lines', mask: 'lines', autoSplit: true, linesClass: 'split-line',
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 115, rotate: 2, duration: 1.2, stagger: 0.1, ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 85%', once: true },
          });
        },
      });
    });
  }

  /* ---------- Hero parallax + ribbons ---------- */
  function heroScroll() {
    gsap.to('.hero__title', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.blob--coral', { yPercent: 40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.set('.ribbon--coral', { yPercent: -50, rotate: -4.5 });
    gsap.set('.ribbon--teal', { yPercent: -50, rotate: 4 });
    const st = { trigger: '.ribbons', start: 'top bottom', end: 'bottom top', scrub: true };
    gsap.to('.ribbon--coral', { rotate: -1.5, ease: 'none', scrollTrigger: st });
    gsap.to('.ribbon--teal', { rotate: 7, ease: 'none', scrollTrigger: { ...st } });
  }

  /* ---------- Manifesto: words fill in as you read ---------- */
  function manifesto() {
    const text = $('[data-fill]');
    if (!text || !window.SplitText) return;
    const split = SplitText.create(text, { type: 'words', wordsClass: 'word-fill' });
    gsap.to(split.words, {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: text, start: 'top 78%', end: 'bottom 42%', scrub: true },
    });
    $$('.float[data-speed]').forEach((img) => {
      gsap.to(img, {
        y: () => parseFloat(img.dataset.speed) * -window.innerHeight, ease: 'none',
        scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
      });
    });
  }

  /* ---------- 3D showreel tunnel ---------- */
  function buildTunnelCards(world) {
    const cards = [];
    $$('.project').forEach((project) => {
      const slug = project.dataset.slug;
      const name = project.dataset.name;
      const desk = document.createElement('figure');
      desk.className = 'tcard';
      desk.innerHTML = `<video data-manual muted loop playsinline preload="none" poster="assets/work/${slug}/poster.webp" data-src="assets/work/${slug}/desktop.mp4"></video><figcaption class="tcard__cap">${name}</figcaption>`;
      const phone = document.createElement('figure');
      phone.className = 'tcard tcard--phone';
      phone.innerHTML = `<img src="assets/work/${slug}/mobile.webp" alt="" loading="lazy" />`;
      cards.push(desk, phone);
    });
    // Interleave so desktop + phone of the same project are not neighbours.
    const ordered = cards.filter((_, i) => i % 2 === 0).flatMap((d, i, arr) => {
      const phone = cards[((i + 3) % arr.length) * 2 + 1];
      return [d, phone];
    });
    ordered.forEach((c) => world.appendChild(c));
    return ordered;
  }

  function tunnel() {
    const world = $('[data-tunnel]');
    if (!world) return;
    const cards = buildTunnelCards(world);
    const SPACING = 560;
    const FAR = -3400;
    const total = cards.length * SPACING + 900;
    const GOLDEN = 2.39996;
    const layout = cards.map((el, i) => {
      const angle = i * GOLDEN + 0.6;
      return { el, angle, z0: -i * SPACING - 300, video: el.querySelector('video'), playing: false };
    });
    const bar = $('.tunnel__progress span');
    const title = $('.tunnel__title');

    function render(progress) {
      const cam = progress * total;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rx = vw < 700 ? vw * 0.34 : vw * 0.33;
      const ry = vh * 0.32;
      layout.forEach((c) => {
        const z = c.z0 + cam;
        let o = 1;
        if (z < FAR) o = 0;
        else if (z < FAR + 900) o = (z - FAR) / 900;
        if (z > 250) o = Math.max(0, 1 - (z - 250) / 450);
        if (progress < 0.06) o *= progress / 0.06; // nothing competes with the headline at the start
        if (o <= 0.001) {
          if (c.el.style.visibility !== 'hidden') c.el.style.visibility = 'hidden';
        } else {
          const x = Math.cos(c.angle) * rx;
          const y = Math.sin(c.angle) * ry;
          const ry3d = (-x / rx) * 14;
          c.el.style.visibility = 'visible';
          c.el.style.opacity = o.toFixed(3);
          c.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) translate(-50%, -50%) rotateY(${ry3d.toFixed(2)}deg)`;
        }
        if (c.video) {
          const shouldPlay = z > FAR + 600 && z < 700;
          if (shouldPlay && !c.playing) { PPQX.playVideo(c.video); c.playing = true; }
          else if (!shouldPlay && c.playing) { c.video.pause(); c.playing = false; }
        }
      });
      if (bar) bar.style.transform = `scaleX(${progress})`;
      if (title) {
        // Headline owns the opening beat, then clears the stage for the fly-through.
        const t = gsap.utils.clamp(0, 1, (progress - 0.03) / 0.1);
        title.style.transform = `scale(${1 + t * 0.35})`;
        title.style.opacity = String(1 - t);
        title.style.filter = t > 0 && t < 1 ? `blur(${(t * 10).toFixed(1)}px)` : (t >= 1 ? 'blur(10px)' : 'none');
      }
    }

    render(0);
    ScrollTrigger.create({
      trigger: '.tunnel', start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => render(self.progress),
      onRefresh: (self) => render(self.progress),
    });
  }

  /* ---------- Selected work reveals ---------- */
  function work() {
    $$('.project').forEach((p) => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: p, start: 'top 82%', once: true },
        onComplete: () => p.classList.add('is-revealed'),
      });
      tl.from(p.querySelector('.browser'), { yPercent: 18, clipPath: 'inset(30% 0% 0% 0% round 14px)', autoAlpha: 0, duration: 1.3, ease: 'expo.out' })
        .from(p.querySelector('.phone'), { y: 120, rotate: 12, autoAlpha: 0, duration: 1.3, ease: 'expo.out' }, '-=1.05')
        .from(p.querySelectorAll('.project__meta > *'), { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out' }, '-=1');
    });
    gsap.from('.filters', { x: 40, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.filters', start: 'top 90%', once: true } });
  }

  /* ---------- Services: pillars + cursor-following preview ---------- */
  function services() {
    gsap.from('.pillar', {
      scale: 0.9, y: 80, autoAlpha: 0, duration: 1.3, stagger: 0.15, ease: 'expo.out',
      scrollTrigger: { trigger: '.pillars', start: 'top 82%', once: true },
    });
    gsap.from('.svc', {
      x: -60, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '.svc-list', start: 'top 85%', once: true },
    });

    const list = $('[data-svc-list]');
    const preview = $('.svc-preview');
    if (!list || !preview || !PPQX.finePointer) return;
    const video = preview.querySelector('video');
    const xTo = gsap.quickTo(preview, 'x', { duration: 0.55, ease: 'power3' });
    const yTo = gsap.quickTo(preview, 'y', { duration: 0.55, ease: 'power3' });
    const rTo = gsap.quickTo(preview, 'rotation', { duration: 0.6, ease: 'power3' });
    let lastX = 0;

    list.addEventListener('pointermove', (e) => {
      const w = preview.offsetWidth;
      const h = preview.offsetHeight;
      xTo(e.clientX - w / 2 + 40);
      yTo(e.clientY - h / 2);
      rTo(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.8));
      lastX = e.clientX;
    });
    list.addEventListener('pointerenter', () => gsap.to(preview, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'power3.out' }));
    list.addEventListener('pointerleave', () => {
      gsap.to(preview, { autoAlpha: 0, scale: 0.6, duration: 0.4, ease: 'power3.in' });
      video.pause();
    });
    $$('.svc', list).forEach((row) => {
      row.addEventListener('pointerenter', () => {
        const src = row.dataset.preview;
        if (video.getAttribute('src') !== src) video.setAttribute('src', src);
        PPQX.playVideo(video);
      });
    });
  }

  /* ---------- Horizontal "What we build" ---------- */
  function build(mm) {
    const section = $('.build');
    const track = $('[data-hscroll]');
    if (!section || !track) return;
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const setHeight = () => { section.style.height = `${distance() + window.innerHeight}px`; };
    setHeight();
    ScrollTrigger.addEventListener('refreshInit', setHeight);

    const st = { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true };
    gsap.to(track, { x: () => -distance(), ease: 'none', scrollTrigger: st });
    gsap.to('[data-drift]', { xPercent: -35, ease: 'none', scrollTrigger: { ...st, scrub: 1 } });
    gsap.to('[data-build-bar]', { scaleX: 1, ease: 'none', scrollTrigger: { ...st, scrub: true } });

    mm.add('(min-width: 861px)', () => {
      $$('.panel__device', track).forEach((dev) => {
        gsap.from(dev, {
          y: 120, rotate: 6, ease: 'none',
          scrollTrigger: { ...st, scrub: true },
        });
      });
    });
  }

  /* ---------- Process (pinned step-through) ---------- */
  function process(mm) {
    mm.add('(min-width: 861px)', () => {
      const steps = $$('[data-step]');
      const num = $('[data-step-num]');
      const bar = $('[data-step-bar]');
      let current = 0;
      const setStep = (idx) => {
        if (idx === current) return;
        current = idx;
        steps.forEach((s, i) => {
          s.classList.toggle('is-active', i === idx);
          s.classList.toggle('is-past', i < idx);
        });
        gsap.fromTo(num, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out' });
        num.textContent = String(idx + 1).padStart(2, '0');
        bar.style.transform = `scaleX(${(idx + 1) / steps.length})`;
      };
      const trig = ScrollTrigger.create({
        trigger: '.process', start: 'top top', end: 'bottom bottom',
        onUpdate: (self) => setStep(Math.min(steps.length - 1, Math.floor(self.progress * steps.length))),
      });
      return () => {
        trig.kill();
        steps.forEach((s) => s.classList.remove('is-past'));
      };
    });
  }

  /* ---------- Why: bento + count-ups ---------- */
  function why() {
    gsap.from('.bento__cell', {
      y: 90, rotate: (i) => (i % 2 ? -2.5 : 2.5), autoAlpha: 0, duration: 1.2, stagger: 0.1, ease: 'expo.out',
      scrollTrigger: { trigger: '.bento', start: 'top 82%', once: true },
    });
    $$('[data-countup]').forEach((el) => {
      const target = parseFloat(el.dataset.countup);
      const obj = { v: 0 };
      gsap.to(obj, {
        v: target, duration: target > 10 ? 2.2 : 1.4, ease: 'power3.out',
        onUpdate: () => { el.textContent = Math.round(obj.v); },
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });
  }

  /* ---------- FAQ + contact ---------- */
  function faqContact() {
    gsap.from('.qa', {
      x: 80, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '.faq__list', start: 'top 85%', once: true },
    });
    gsap.from('.contact__direct > *', {
      y: 50, autoAlpha: 0, duration: 1, stagger: 0.1, ease: 'power3.out',
      scrollTrigger: { trigger: '.contact__grid', start: 'top 85%', once: true },
    });
    gsap.from('.form', {
      y: 100, rotate: 3, autoAlpha: 0, duration: 1.3, ease: 'expo.out',
      scrollTrigger: { trigger: '.contact__grid', start: 'top 85%', once: true },
    });
  }

  /* ---------- Footer wordmark ---------- */
  function footer() {
    const word = $('.footer__word');
    if (!word) return;
    const html = [...word.childNodes].map((node) => {
      if (node.nodeType === Node.TEXT_NODE) return [...node.textContent].map((ch) => `<span class="fchar">${ch}</span>`).join('');
      return `<span class="fchar coral-char" style="color:var(--coral)">${node.textContent}</span>`;
    }).join('');
    word.innerHTML = html;
    word.style.overflow = 'hidden';
    gsap.from($$('.fchar', word), {
      yPercent: 100, ease: 'none', stagger: 0.05,
      scrollTrigger: { trigger: '.footer', start: 'top 85%', end: 'bottom bottom', scrub: true },
    });
  }

  /* ---------- Header colour zones / dock state ---------- */
  function zones() {
    const header = $('[data-header]');
    $$('[data-zone]').forEach((zone) => {
      const dark = ['teal', 'dark'].includes(zone.dataset.zone);
      ScrollTrigger.create({
        trigger: zone, start: 'top 40px', end: 'bottom 40px',
        onToggle: (self) => { if (self.isActive) header.classList.toggle('on-dark', dark); },
      });
    });
    const links = $$('.dock__link');
    links.forEach((link) => {
      const target = $(link.getAttribute('href'));
      if (!target) return;
      ScrollTrigger.create({
        trigger: target, start: 'top 50%', end: 'bottom 50%',
        onToggle: (self) => link.classList.toggle('is-active', self.isActive),
      });
    });
    const wa = $('.wa-float');
    ScrollTrigger.create({
      trigger: '.manifesto', start: 'top 60%', end: 'max',
      onToggle: (self) => wa.classList.toggle('is-visible', self.isActive),
    });
  }

  PPQX.initScenes = function () {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const mm = gsap.matchMedia();
    splitHeadings();
    heroScroll();
    manifesto();
    tunnel();
    work();
    services();
    build(mm);
    process(mm);
    why();
    faqContact();
    footer();
    zones();
  };
})();
