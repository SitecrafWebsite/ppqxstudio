// Visual QA: screenshots the local site at many scroll depths (desktop + mobile).
// Usage: node review.mjs <outDir> [desktop|mobile]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2];
const which = process.argv[3] || 'desktop';
const URL = 'http://127.0.0.1:5173/';
fs.mkdirSync(OUT, { recursive: true });

const shots = [
  ['hero', 'top', 0],
  ['ribbons', '.ribbons', -500],
  ['manifesto', '.manifesto', 120],
  ['tunnel-a', '.tunnel', 0.18],
  ['tunnel-b', '.tunnel', 0.5],
  ['tunnel-c', '.tunnel', 0.85],
  ['work-a', '.work', 0],
  ['work-b', '.work', 900],
  ['work-c', '.work', 1900],
  ['work-d', '.work', 2900],
  ['services-a', '.services', 0],
  ['services-b', '.services', 800],
  ['services-c', '.services', 1500],
  ['build-a', '.build', 0.05],
  ['build-b', '.build', 0.4],
  ['build-c', '.build', 0.75],
  ['build-d', '.build', 0.99],
  ['process-a', '.process', 0.1],
  ['process-b', '.process', 0.6],
  ['why-a', '.why', 0],
  ['why-b', '.why', 700],
  ['faq', '.faq', 0],
  ['contact-a', '.contact', 0],
  ['contact-b', '.contact', 700],
  ['footer', 'bottom', 0],
];

const viewport = which === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: which === 'mobile', hasTouch: which === 'mobile' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(6500);

for (const [name, sel, offset] of shots) {
  await page.evaluate(async ([sel, offset]) => {
    const lenis = window.PPQX && window.PPQX.lenis;
    let y;
    if (sel === 'top') y = 0;
    else if (sel === 'bottom') y = document.documentElement.scrollHeight;
    else {
      const el = document.querySelector(sel);
      const top = el.getBoundingClientRect().top + window.scrollY;
      // fractional offset = progress through a tall pinned section
      y = offset > 0 && offset < 1 ? top + (el.offsetHeight - innerHeight) * offset : top + offset;
    }
    // Step through intermediate positions so scroll-triggered reveals fire.
    const from = window.scrollY;
    const steps = 12;
    for (let i = 1; i <= steps; i++) {
      const yy = from + ((y - from) * i) / steps;
      if (lenis) lenis.scrollTo(yy, { immediate: true, force: true }); else window.scrollTo(0, yy);
      await new Promise((r) => setTimeout(r, 40));
    }
  }, [sel, offset]);
  await page.waitForTimeout(1600);
  await page.screenshot({ path: path.join(OUT, `${which}-${name}.jpg`), type: 'jpeg', quality: 70 });
}
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await browser.close();
