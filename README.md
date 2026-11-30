# PPQX Studio — website

Static site (no build step). Open `index.html` through any static server, e.g.

```
python -m http.server 5173
```

## Structure

```
index.html              – all page content (projects live here as <article class="project">)
assets/css/base.css     – tokens, type, buttons, header, dock, cursor, loader
assets/css/sections.css – hero, ribbons, manifesto, 3D tunnel, work, services
assets/css/sections-2.css – what-we-build, process, why, FAQ, contact, footer, responsive
assets/js/ui.js         – cursor, magnetic buttons, marquees, lazy video, filters, contact form
assets/js/scenes.js     – GSAP/ScrollTrigger choreography (intro, tunnel, horizontal, process…)
assets/js/main.js       – Lenis smooth scroll + boot
assets/img/             – logo cut-outs (teal + light), favicon, OG image
assets/work/<slug>/     – poster.webp, mobile.webp, desktop.mp4, mobile.mp4 (3.5s loops)
tools/                  – capture + QA scripts (not needed in production)
```

Libraries load from CDNs: GSAP 3.13 (+ScrollTrigger, SplitText), Lenis, Fontshare (Clash Display, Satoshi), Google Fonts (Instrument Serif, JetBrains Mono).

## Adding or refreshing a portfolio project

1. Add `{ slug, url }` to `SITES` in `tools/capture.mjs`.
2. `cd tools && npm install && node capture.mjs <slug>` (uses the installed Google Chrome).
   - Sites with a full-screen fixed stage need `keepFixed: true`; slow intros need `settle: <ms>`.
3. Copy an existing `<article class="project">` in `index.html` and update slug, name, link and copy.
   The 3D showreel tunnel picks it up automatically.

Deploy only `index.html` and `assets/` — `tools/` (with its node_modules) stays local.
