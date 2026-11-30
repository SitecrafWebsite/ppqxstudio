// Screenshots of reference sites at several scroll depths (design study only, not shipped).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2];
const sites = {
  visuvate: 'https://visuvate.com/',
  marcus: 'https://www.marcuslorenzet.com/',
  reva: 'https://revaprasetya.com/',
};
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
for (const [name, url] of Object.entries(sites)) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(4000);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    const steps = Math.min(8, Math.ceil(h / 900));
    for (let i = 0; i < steps; i++) {
      await page.mouse.wheel(0, i === 0 ? 0 : 900);
      await page.waitForTimeout(1600);
      await page.screenshot({ path: path.join(OUT, `${name}-${i}.jpg`), quality: 60, type: 'jpeg' });
    }
    console.log(name, 'height', h);
  } catch (e) { console.log(name, 'ERR', e.message); }
  await page.close();
}
await browser.close();
