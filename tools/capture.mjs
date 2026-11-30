// Captures portfolio media for each client site:
//   poster.webp  – desktop hero screenshot
//   (poster/mobile stills are the first frame of each loop)
//   mobile.webp  – mobile hero screenshot
//   desktop.mp4  – 3.5s smooth scroll loop (desktop)
//   mobile.mp4   – 3.5s smooth scroll loop (mobile)
// Usage: node capture.mjs [slug ...]
import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const OUT_ROOT = path.resolve(import.meta.dirname, '../assets/work');
const FPS = 30;
const SECONDS = 3.5;
const FRAMES = Math.round(FPS * SECONDS);
const HOLD = 0.14; // fraction of the clip that holds on the hero before scrolling
const FULL_MAX_H = 7200;

const SITES = [
  { slug: 'sitecraf', url: 'https://sitecraf.com/', hidePrices: true },
  { slug: 'webmatrix', url: 'https://webmatrixsolutions.com/' },
  { slug: 'centurion', url: 'https://centurion-diamond-redesign-2.vercel.app', settle: 9000, keepFixed: true },
  { slug: '3dpixel', url: 'https://3dpixelstudio.com/' },
  { slug: 'tripandaman', url: 'https://tripandaman.in/' },
  { slug: 'bonton', url: 'https://bonton1951.com/' },
  { slug: 'therzz', url: 'https://therzz.com/' },
];

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

async function tidy(page, keepFixed = false) {
  await page.keyboard.press('Escape').catch(() => {});
  await page.evaluate((keepFixed) => {
    const labels = /^(accept( all)?|i agree|agree|got it|ok(ay)?|allow( all)?|close|no,? thanks|dismiss|×|✕|x)$/i;
    document.querySelectorAll('button, a, [role=button], .close, [aria-label*="close" i]').forEach((el) => {
      const txt = (el.innerText || el.getAttribute('aria-label') || '').trim();
      const r = el.getBoundingClientRect();
      if (r.width && r.height && (labels.test(txt) || /close/i.test(el.getAttribute('aria-label') || ''))) {
        const inOverlay = el.closest('[role=dialog], [class*=modal i], [class*=popup i], [class*=cookie i], [id*=cookie i], [class*=newsletter i], [class*=klaviyo i]');
        if (inOverlay) el.click();
      }
    });
    // Hide large fixed overlays (modals, newsletter pop-ups) and chat bubbles.
    const vw = innerWidth, vh = innerHeight;
    document.querySelectorAll('body *').forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.position !== 'fixed') return;
      const r = el.getBoundingClientRect();
      const cover = (Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0))) / (vw * vh);
      const isOverlay = !keepFixed && cover > 0.45 && !/header|nav|menu/i.test(el.className + el.id + el.tagName);
      const isCookie = /cookie|consent|gdpr|klaviyo|popup|newsletter/i.test(String(el.className) + el.id);
      if (isOverlay || isCookie) el.style.setProperty('display', 'none', 'important');
    });
    document.querySelectorAll('iframe[src*="tawk"], iframe[title*="chat" i], #launcher, [id*="chat-widget" i]').forEach((el) => el.style.setProperty('display', 'none', 'important'));
    document.documentElement.style.overflowY = 'auto';
    document.body.style.overflowY = 'auto';
  }, keepFixed);
}

// Removes visible price amounts (₹…) so a portfolio clip never shows a client's pricing:
// stat cells with a price are dropped, short price chips are hidden, and in longer
// copy only the sentence that contains the price is removed.
async function hidePrices(page) {
  return page.evaluate(() => {
    const PRICE = /₹/;
    const texts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) if (PRICE.test(walker.currentNode.textContent)) texts.push(walker.currentNode);
    let hidden = 0;
    const grids = new Set();
    texts.forEach((node) => {
      const el = node.parentElement;
      if (!el || !el.isConnected) return;
      const cell = el.closest('dl > div');
      if (cell) {
        cell.style.setProperty('display', 'none', 'important');
        grids.add(cell.parentElement);
        hidden++;
        return;
      }
      if (el.textContent.trim().length <= 30) {
        el.style.setProperty('display', 'none', 'important');
        hidden++;
        return;
      }
      el.textContent = el.textContent
        .replace(/\s*[^.!?]*₹[^.!?]*[.!?]?/g, '')
        .replace(/([.!?])(?=\S)/g, '$1 ')
        .trim();
      hidden++;
    });
    grids.forEach((grid) => {
      const visible = [...grid.children].filter((c) => getComputedStyle(c).display !== 'none').length;
      grid.style.setProperty('grid-template-columns', `repeat(${visible}, minmax(0, 1fr))`, 'important');
    });
    return hidden;
  });
}

async function primePage(page, url, settle = 4500, keepFixed = false, stripPrices = false) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await page.addStyleTag({ content: '::-webkit-scrollbar{display:none!important} html{scrollbar-width:none!important}' }).catch(() => {});
  await page.waitForTimeout(settle);
  await tidy(page, keepFixed);
  // Walk the page once so lazy images load, then return to the top.
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const vh = page.viewportSize().height;
  for (let y = 0; y < Math.min(h, FULL_MAX_H); y += vh * 0.7) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(350);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(2200);
  await tidy(page, keepFixed);
  if (stripPrices) console.log(`  hid ${await hidePrices(page)} price mentions`);
  return page.evaluate(() => document.documentElement.scrollHeight);
}

// Finds how the page scrolls: the document, an inner overflow container, or
// (for scroll-hijacking sites) nothing at all — in which case we send wheel events.
async function detectScroller(page) {
  return page.evaluate(() => {
    const doc = document.scrollingElement;
    if (doc.scrollHeight > innerHeight + 200) return { mode: 'window', range: doc.scrollHeight - innerHeight };
    let best = null;
    document.querySelectorAll('body *').forEach((el) => {
      const oy = getComputedStyle(el).overflowY;
      const range = el.scrollHeight - el.clientHeight;
      if ((oy === 'auto' || oy === 'scroll') && range > 200 && (!best || range > best.range)) best = { el, range };
    });
    if (best) { best.el.setAttribute('data-ppqx-scroller', ''); return { mode: 'element', range: best.range }; }
    return { mode: 'wheel', range: Infinity };
  });
}

async function scrollTo(page, mode, y, prevY) {
  if (mode === 'window') return page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y);
  if (mode === 'element') return page.evaluate((yy) => { document.querySelector('[data-ppqx-scroller]').scrollTop = yy; }, y);
  if (y !== prevY) await page.mouse.wheel(0, y - prevY);
}

async function recordLoop(page, outFile, distance, width, posterFile, posterWidth) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ppqx-frames-'));
  const vp = page.viewportSize();
  await page.mouse.move(vp.width - 6, vp.height * 0.55);
  const { mode, range } = await detectScroller(page);
  const dist = Math.max(0, Math.min(distance, range));
  let prev = 0;
  for (let i = 0; i < FRAMES; i++) {
    const t = i / (FRAMES - 1);
    const p = t < HOLD ? 0 : ease((t - HOLD) / (1 - HOLD));
    const y = Math.round(p * dist);
    await scrollTo(page, mode, y, prev);
    prev = y;
    await page.waitForTimeout(mode === 'wheel' ? 70 : 25);
    await page.screenshot({ path: path.join(tmp, `f${String(i).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 92 });
  }
  await sharp(path.join(tmp, 'f000.jpg')).resize(posterWidth).webp({ quality: 82 }).toFile(posterFile);
  console.log(`  ${path.basename(outFile)}: scroll mode=${mode}, distance=${dist}`);
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%03d.jpg'),
    '-vf', `scale=${width}:-2:flags=lanczos`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', outFile,
  ]);
  fs.rmSync(tmp, { recursive: true, force: true });
}

async function captureSite(browser, site) {
  const { slug, url } = site;
  const dir = path.join(OUT_ROOT, slug);
  fs.mkdirSync(dir, { recursive: true });

  // Desktop
  const desk = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const dp = await desk.newPage();
  const h = await primePage(dp, url, site.settle, site.keepFixed, site.hidePrices);
  await recordLoop(dp, path.join(dir, 'desktop.mp4'), 900 * 2.4, 1280, path.join(dir, 'poster.webp'), 1440);
  await desk.close();

  // Mobile
  const mob = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  const mp = await mob.newPage();
  await primePage(mp, url, site.settle, site.keepFixed, site.hidePrices);
  await recordLoop(mp, path.join(dir, 'mobile.mp4'), 844 * 2.6, 540, path.join(dir, 'mobile.webp'), 600);
  await mob.close();

  console.log(`✓ ${slug} (page height ${h}px)`);
}

const only = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
for (const site of SITES.filter((s) => !only.length || only.includes(s.slug))) {
  try {
    await captureSite(browser, site);
  } catch (e) {
    console.log(`✗ ${site.slug}: ${e.message}`);
  }
}
await browser.close();
