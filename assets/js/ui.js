/* =========================================================
   PPQX Studio — UI behaviours (no scroll choreography here)
   ========================================================= */
(function () {
  'use strict';

  const PPQX = (window.PPQX = window.PPQX || {});
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  PPQX.finePointer = finePointer;
  PPQX.reducedMotion = reducedMotion;

  const WHATSAPP_NUMBER = '919953471879';
  const EMAIL = 'info@ppqxstudio.com';

  /* ---------- Lazy, visibility-aware video playback ---------- */
  function loadVideo(video) {
    if (!video.src && video.dataset.src) video.src = video.dataset.src;
  }
  function playSafe(video) {
    loadVideo(video);
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }
  PPQX.playVideo = playSafe;

  function initVideos() {
    const videos = document.querySelectorAll('video:not([data-manual])');
    if (!('IntersectionObserver' in window)) {
      videos.forEach(playSafe);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const v = entry.target;
          if (entry.isIntersecting) playSafe(v);
          else if (!v.paused) v.pause();
        });
      },
      { rootMargin: '200px 0px 200px 0px', threshold: 0.01 }
    );
    videos.forEach((v) => {
      if (v.closest('.svc-preview')) return;
      io.observe(v);
    });
  }

  /* ---------- Custom cursor ---------- */
  function initCursor() {
    const cursor = document.querySelector('.cursor');
    if (!cursor || !finePointer || !window.gsap) return;
    const dot = cursor.querySelector('.cursor__dot');
    const ring = cursor.querySelector('.cursor__ring');
    const label = cursor.querySelector('.cursor__label');
    const dotX = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3' });
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3' });
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });

    let shown = false;
    window.addEventListener('pointermove', (e) => {
      if (!shown) {
        shown = true;
        gsap.set([dot, ring], { x: e.clientX, y: e.clientY });
        gsap.to(cursor, { opacity: 1, duration: 0.3 });
      }
      dotX(e.clientX); dotY(e.clientY); ringX(e.clientX); ringY(e.clientY);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const labelled = e.target.closest('[data-cursor]');
      const interactive = e.target.closest('a, button, summary, label, input, textarea');
      cursor.classList.toggle('is-label', Boolean(labelled));
      cursor.classList.toggle('is-hover', !labelled && Boolean(interactive));
      if (labelled) label.textContent = labelled.dataset.cursor;
    });
    document.addEventListener('pointerleave', () => gsap.to(cursor, { opacity: 0, duration: 0.3 }));
    document.addEventListener('pointerenter', () => gsap.to(cursor, { opacity: 1, duration: 0.3 }));
  }

  /* ---------- Magnetic elements ---------- */
  function initMagnetic() {
    if (!finePointer || reducedMotion || !window.gsap) return;
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const strength = el.classList.contains('big-link') ? 0.12 : 0.3;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        gsap.to(el, { x: dx * strength, y: dy * strength * 1.2, duration: 0.5, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' }));
    });
  }

  /* ---------- Velocity-reactive marquees ---------- */
  const MARQUEE_COPIES = 3;

  function initMarquees() {
    if (!window.gsap) return;
    const tracks = [...document.querySelectorAll('[data-marquee]')].map((track) => {
      // Clone the items for a seamless loop; clones stay silent for screen readers.
      const originals = [...track.children];
      for (let i = 1; i < MARQUEE_COPIES; i += 1) {
        originals.forEach((item) => {
          const clone = item.cloneNode(true);
          clone.setAttribute('aria-hidden', 'true');
          track.appendChild(clone);
        });
      }
      return { track, dir: track.dataset.marquee === 'right' ? 1 : -1, x: 0, half: 0 };
    });
    const measure = () => tracks.forEach((t) => {
      const gap = parseFloat(getComputedStyle(t.track).columnGap) || 0;
      t.half = (t.track.scrollWidth + gap) / MARQUEE_COPIES;
    });
    measure();
    window.addEventListener('resize', measure);
    document.fonts && document.fonts.ready.then(measure);

    const BASE_SPEED = reducedMotion ? 0 : 0.9; // px per frame at 60fps
    gsap.ticker.add((time, delta) => {
      const boost = 1 + Math.min(Math.abs(PPQX.velocity || 0) * 0.12, 6);
      const step = BASE_SPEED * boost * (delta / 16.67);
      tracks.forEach((t) => {
        if (!t.half) return;
        t.x += step * t.dir;
        if (t.x <= -t.half) t.x += t.half;
        if (t.x >= 0 && t.dir === 1) t.x -= t.half;
        t.track.style.transform = `translate3d(${t.x}px,0,0)`;
      });
    });
  }

  /* ---------- Hero chip tilt ---------- */
  function initTilt() {
    if (!finePointer || reducedMotion || !window.gsap) return;
    const chips = document.querySelectorAll('[data-tilt]');
    const hero = document.querySelector('.hero');
    if (!hero || !chips.length) return;
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      chips.forEach((chip, i) => {
        const dir = i % 2 ? -1 : 1;
        gsap.to(chip, { rotation: dir * 3 + nx * 10, x: nx * 24 * dir, y: ny * 16, duration: 1, ease: 'power3.out' });
      });
    });
  }

  /* ---------- Project filters ---------- */
  function initFilters() {
    const grid = document.querySelector('[data-work-grid]');
    const buttons = document.querySelectorAll('[data-filter]');
    if (!grid || !buttons.length) return;
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        grid.classList.toggle('is-filtered', filter !== 'all');
        const shown = [];
        grid.querySelectorAll('.project').forEach((p) => {
          const visible = filter === 'all' || p.dataset.cat === filter;
          p.classList.toggle('is-hidden', !visible);
          if (visible) shown.push(p);
        });
        if (window.gsap) {
          gsap.fromTo(shown, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' });
        }
        if (PPQX.lenis) PPQX.lenis.resize(); // page height just changed; anchor jumps rely on it
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      });
    });
  }

  /* ---------- Contact form → WhatsApp / email ---------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^\+?[\d\s()-]{8,18}$/;

  function setError(field, message) {
    const wrap = field.closest('.field');
    wrap.classList.toggle('has-error', Boolean(message));
    wrap.querySelector('.field__err').textContent = message || '';
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function validate(form) {
    const name = form.elements.name;
    const contact = form.elements.contact;
    const message = form.elements.message;
    const errors = [];
    const n = name.value.trim();
    const c = contact.value.trim();
    const m = message.value.trim();
    setError(name, n.length < 2 ? 'Please tell us your name.' : '');
    if (n.length < 2) errors.push(name);
    const contactOk = EMAIL_RE.test(c) || PHONE_RE.test(c);
    setError(contact, contactOk ? '' : 'Enter a valid email or phone number.');
    if (!contactOk) errors.push(contact);
    setError(message, m.length < 10 ? 'A few more words about your project, please.' : '');
    if (m.length < 10) errors.push(message);
    return { ok: errors.length === 0, first: errors[0], data: { name: n, contact: c, message: m } };
  }

  function buildMessage(form, data) {
    const types = [...form.querySelectorAll('input[name="type"]:checked')].map((i) => i.value);
    return [
      'Hi PPQX Studio! I would like to discuss a project.',
      '',
      `Name: ${data.name}`,
      `Contact: ${data.contact}`,
      `Looking for: ${types.length ? types.join(', ') : 'Not sure yet'}`,
      '',
      `Project: ${data.message}`,
    ].join('\n');
  }

  function initForm() {
    const form = document.querySelector('[data-form]');
    if (!form) return;
    const note = document.createElement('p');
    note.className = 'form__note';
    note.setAttribute('role', 'status');
    form.appendChild(note);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const channel = (e.submitter && e.submitter.dataset.send) || 'whatsapp';
      const result = validate(form);
      if (!result.ok) {
        result.first.focus();
        note.textContent = '';
        return;
      }
      const text = buildMessage(form, result.data);
      if (channel === 'email') {
        const subject = `New project enquiry — ${result.data.name}`;
        window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
        note.textContent = 'Opening your email app… If nothing happens, write to us at ' + EMAIL + '.';
      } else {
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        note.textContent = 'Opening WhatsApp with your message ready to send. Talk soon!';
      }
    });
    form.addEventListener('input', (e) => {
      if (e.target.closest('.field.has-error')) setError(e.target, '');
    });
  }

  /* ---------- Misc ---------- */
  function initYear() {
    const el = document.querySelector('[data-year]');
    if (el) el.textContent = String(new Date().getFullYear());
  }

  PPQX.initUI = function () {
    initVideos();
    initCursor();
    initMagnetic();
    initMarquees();
    initTilt();
    initFilters();
    initForm();
    initYear();
  };
})();
