/* =========================================================
   PPQX Studio — GSAP scroll scenes
   ========================================================= */
(function () {
  'use strict';

  const PPQX = (window.PPQX = window.PPQX || {});
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  /* ---------- Breakpoints (keep in sync with assets/css/mobile.css) ---------- */
  const DESKTOP = '(min-width: 861px)';
  const PHONE = '(max-width: 860px)';
  // Pinned phone scenes need room to breathe; short landscape screens scroll normally.
  const PHONE_PINNED = '(max-width: 860px) and (min-height: 480px)';
  const isPhone = () => window.matchMedia(PHONE).matches;

  /**
   * Entrance animation for a group. Desktop: the whole group staggers in together.
   * Phone: the group is stacked, so each item waits until it is actually on screen.
   */
  function revealGroup(selector, groupTrigger, from, { stagger = 0.1, start = 'top 85%' } = {}) {
    const clearProps = 'transform,opacity,visibility'; // hand control back to CSS states
    if (!isPhone()) {
      gsap.from(selector, { ...from, stagger, clearProps, scrollTrigger: { trigger: groupTrigger, start, once: true } });
      return;
    }
    $$(selector).forEach((el, i) => {
      const value = (v) => (typeof v === 'function' ? v(i) : v);
      const own = Object.fromEntries(Object.entries(from).map(([k, v]) => [k, value(v)]));
      gsap.from(el, { ...own, clearProps, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });
  }

  /* ---------- Preloader → hero intro ---------- */
  PPQX.runIntro = function ({ onInteractive, onDone }) {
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
        .add(() => { document.body.classList.remove('is-loading'); onInteractive(); }, '-=0.6')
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
    if (PPQX.finePointer) return;
    // Touch has no cursor to tilt the hero chips, so scrolling does it.
    gsap.to('.chip', {
      rotation: (i) => (i % 2 ? -12 : 12), x: (i) => (i % 2 ? -14 : 14), ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.4 },
    });
  }

  /* ---------- Manifesto: words fill in as you read ---------- */
  function manifesto(mm) {
    const text = $('[data-fill]');
    if (!text || !window.SplitText) return;
    const split = SplitText.create(text, { type: 'words', wordsClass: 'word-fill' });
    const fill = (scrollTrigger) => gsap.fromTo(split.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger });
    const floats = $$('.float[data-speed]');

    mm.add(DESKTOP, () => {
      fill({ trigger: text, start: 'top 78%', end: 'bottom 42%', scrub: true });
      floats.forEach((img) => {
        gsap.to(img, {
          y: () => parseFloat(img.dataset.speed) * -window.innerHeight, ease: 'none',
          scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
        });
      });
    });

    // Phone: the statement holds still while it fills, so a quick flick cannot skip it.
    mm.add(PHONE_PINNED, () => {
      fill({ trigger: '.manifesto', start: 'top 40%', end: 'bottom 135%', scrub: 0.3 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.manifesto', start: 'top 30%', end: 'bottom bottom', scrub: 0.5 } });
      floats.forEach((img, i) => {
        const side = i % 2 ? 1 : -1;
        tl.from(img, { xPercent: side * 190, rotation: side * 40, duration: 0.35, ease: 'power2.out' }, i * 0.08)
          .fromTo(img, { y: 0 }, { y: i < 2 ? -46 : 40, duration: 1, ease: 'none' }, 0);
      });
    });

    mm.add('(max-width: 860px) and (max-height: 479px)', () => {
      fill({ trigger: text, start: 'top 85%', end: 'bottom 60%', scrub: true });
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
    const stage = $('.tunnel__stage');
    const GOLDEN = 2.39996;
    const LEAD = 300;
    const layout = cards.map((el, i) => ({
      el, angle: i * GOLDEN + 0.6, index: i, video: el.querySelector('video'), playing: false,
    }));
    const last = cards.length - 1;

    // Phones get a tighter tunnel with bigger cards, and the flight lands on the last card
    // instead of running on into empty space. Fewer videos decode at once, too.
    const DESKTOP_VIEW = { spacing: 560, far: -3400, rx: 0.33, ry: 0.32, playFrom: -2800, total: cards.length * 560 + 900, land: false };
    const PHONE_VIEW = { spacing: 430, far: -2300, rx: 0.27, ry: 0.25, playFrom: -1200, total: last * 430 + LEAD - 120, land: true };
    let view = DESKTOP_VIEW;
    let size = { w: 0, h: 0 };
    // Measured from the stage, not the window: the window resizes as mobile toolbars slide away.
    const measure = () => {
      view = isPhone() ? PHONE_VIEW : DESKTOP_VIEW;
      size = { w: stage.clientWidth, h: stage.clientHeight };
    };
    const bar = $('.tunnel__progress span');
    const title = $('.tunnel__title');

    function render(progress) {
      const cam = progress * view.total;
      const rx = size.w * view.rx;
      const ry = size.h * view.ry;
      layout.forEach((c) => {
        const z = cam - c.index * view.spacing - LEAD;
        let o = 1;
        if (z < view.far) o = 0;
        else if (z < view.far + 900) o = (z - view.far) / 900;
        if (z > 250) o = Math.max(0, 1 - (z - 250) / 450);
        if (progress < 0.06) o *= progress / 0.06; // nothing competes with the headline at the start
        if (o <= 0.001) {
          if (c.el.style.visibility !== 'hidden') c.el.style.visibility = 'hidden';
        } else {
          const spread = view.land && c.index === last ? 0 : 1;
          const x = Math.cos(c.angle) * rx * spread;
          const y = Math.sin(c.angle) * ry * spread;
          const ry3d = (-x / rx) * 14;
          c.el.style.visibility = 'visible';
          c.el.style.opacity = o.toFixed(3);
          c.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) translate(-50%, -50%) rotateY(${ry3d.toFixed(2)}deg)`;
        }
        if (c.video) {
          const shouldPlay = z > view.playFrom && z < 700;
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
        if (PPQX.finePointer) title.style.filter = t > 0 && t < 1 ? `blur(${(t * 10).toFixed(1)}px)` : (t >= 1 ? 'blur(10px)' : 'none');
      }
    }

    measure();
    render(0);
    ScrollTrigger.create({
      trigger: '.tunnel', start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => render(self.progress),
      onRefresh: (self) => { measure(); render(self.progress); },
    });
  }

  /* ---------- Selected work reveals ---------- */
  function work() {
    $$('.project').forEach((p) => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: p, start: 'top 82%', once: true },
        onComplete: () => p.classList.add('is-revealed'),
      });
      tl.from(p.querySelector('.browser'), { yPercent: 18, clipPath: 'inset(30% 0% 0% 0% round 14px)', autoAlpha: 0, duration: 1.3, ease: 'expo.out', clearProps: 'all' })
        .from(p.querySelector('.phone'), { y: 120, rotate: 12, autoAlpha: 0, duration: 1.3, ease: 'expo.out', clearProps: 'all' }, '-=1.05')
        .from(p.querySelectorAll('.project__meta > *'), { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out' }, '-=1');
    });
    gsap.from('.filters', { ...(isPhone() ? { y: 30 } : { x: 40 }), autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.filters', start: 'top 90%', once: true } });
  }

  /* ---------- Services: pillars + cursor-following preview ---------- */
  function services() {
    revealGroup('.pillar', '.pillars', { scale: 0.9, y: 80, autoAlpha: 0, duration: 1.3, ease: 'expo.out' }, { stagger: 0.15, start: 'top 82%' });
    revealGroup('.svc', '.svc-list', { x: -60, autoAlpha: 0, duration: 1, ease: 'power3.out' }, { stagger: 0.08 });

    const list = $('[data-svc-list]');
    const preview = $('.svc-preview');
    if (!list || !preview) return;
    if (!PPQX.finePointer) {
      touchServicePreview(list, preview);
      return;
    }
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

  /** Touch: the row crossing mid-screen lights up and carries the preview video. */
  function touchServicePreview(list, preview) {
    const video = preview.querySelector('video');
    preview.classList.add('svc-preview--inline');
    $$('.svc', list).forEach((row) => {
      ScrollTrigger.create({
        trigger: row, start: 'top 55%', end: 'bottom 55%',
        onToggle: (self) => {
          row.classList.toggle('is-inview', self.isActive);
          if (!self.isActive) {
            if (preview.parentElement === row) video.pause();
            return;
          }
          row.appendChild(preview);
          video.poster = row.dataset.preview.replace('desktop.mp4', 'poster.webp');
          video.src = row.dataset.preview;
          PPQX.playVideo(video);
        },
      });
    });
  }

  /* ---------- Touch stand-in for hover: react when centred on screen ---------- */
  function touchFocus() {
    if (PPQX.finePointer) return;
    $$('.project__media, .pillar, .bento__cell--ink').forEach((el) => {
      ScrollTrigger.create({
        trigger: el, start: 'top 45%', end: 'bottom 40%',
        onToggle: (self) => el.classList.toggle('is-inview', self.isActive),
      });
    });
  }

  /* ---------- UI/UX cases: phones drift, long screens scroll themselves ---------- */
  function design() {
    const cases = $$('.case');
    if (!cases.length) return;
    cases.forEach((card) => {
      gsap.from(card, {
        y: 90, autoAlpha: 0, duration: 1.2, ease: 'expo.out', clearProps: 'transform,opacity,visibility',
        scrollTrigger: { trigger: card, start: 'top 90%', once: true },
      });
      const stage = $('.case__stage', card);
      const scroll = { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: 0.4, invalidateOnRefresh: true };
      $$('[data-shift]', card).forEach((el) => {
        const shift = parseFloat(el.dataset.shift);
        gsap.fromTo(el, { y: shift }, { y: -shift * 0.5, ease: 'none', scrollTrigger: { ...scroll } });
      });
      $$('[data-pan]', card).forEach((img) => {
        gsap.to(img, {
          y: () => Math.min(0, img.parentElement.clientHeight - img.offsetHeight), ease: 'none',
          scrollTrigger: { ...scroll, start: 'top 55%', end: 'bottom 10%' },
        });
      });
    });
    gsap.from('.reel__row', {
      y: 60, autoAlpha: 0, duration: 1.1, stagger: 0.12, ease: 'power3.out',
      scrollTrigger: { trigger: '.reel', start: 'top 88%', once: true },
    });
  }

  /* ---------- Horizontal "What we build" ---------- */
  function build(mm) {
    const section = $('.build');
    const pin = $('.build__pin');
    const track = $('[data-hscroll]');
    if (!section || !track) return;
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const setHeight = () => { section.style.height = `${distance() + pin.offsetHeight}px`; };
    setHeight();
    ScrollTrigger.addEventListener('refreshInit', setHeight);

    const st = { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true };
    const slide = gsap.to(track, { x: () => -distance(), ease: 'none', scrollTrigger: st });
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
    mm.add(PHONE, () => {
      $$('.panel', track).forEach((panel) => {
        const along = { trigger: panel, containerAnimation: slide, scrub: true };
        const device = $('.panel__device', panel);
        if (device) gsap.from(device, { y: 90, rotate: 9, ease: 'none', scrollTrigger: { ...along, start: 'left 95%', end: 'left 15%' } });
        gsap.fromTo($('.panel__num', panel), { x: 70 }, { x: -50, ease: 'none', scrollTrigger: { ...along, start: 'left right', end: 'right left' } });
      });
    });
  }

  /* ---------- Process (pinned step-through) ---------- */
  function process(mm) {
    mm.add(`${DESKTOP}, ${PHONE_PINNED}`, () => {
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
    revealGroup('.bento__cell', '.bento', { y: 90, rotate: (i) => (i % 2 ? -2.5 : 2.5), autoAlpha: 0, duration: 1.2, ease: 'expo.out' }, { start: 'top 82%' });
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
    revealGroup('.qa', '.faq__list', { ...(isPhone() ? { y: 50 } : { x: 80 }), autoAlpha: 0, duration: 1, ease: 'power3.out' }, { stagger: 0.08 });
    revealGroup('.contact__direct > *', '.contact__grid', { y: 50, autoAlpha: 0, duration: 1, ease: 'power3.out' });
    gsap.from('.form', {
      y: 100, rotate: 3, autoAlpha: 0, duration: 1.3, ease: 'expo.out',
      scrollTrigger: { trigger: isPhone() ? '.form' : '.contact__grid', start: 'top 85%', once: true },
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
      // On phones it would sit on top of the form, which has its own WhatsApp buttons.
      trigger: '.manifesto', start: 'top 60%',
      ...(isPhone() ? { endTrigger: '.contact', end: 'top 70%' } : { end: 'max' }),
      onToggle: (self) => wa.classList.toggle('is-visible', self.isActive),
    });
  }

  PPQX.initScenes = function () {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const mm = gsap.matchMedia();
    splitHeadings();
    heroScroll();
    manifesto(mm);
    tunnel();
    work();
    design();
    services();
    build(mm);
    process(mm);
    why();
    faqContact();
    footer();
    zones();
    touchFocus();
  };
})();
