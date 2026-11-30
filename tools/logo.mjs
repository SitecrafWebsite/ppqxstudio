// Cuts the monogram and wordmark out of "website logo.png", keys out the ivory
// background, and writes teal (light-bg) and ivory (dark-bg) variants + favicons.
import sharp from 'sharp';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'website logo.png');
const OUT = path.join(ROOT, 'assets/img');
const BG = [240, 235, 229];
const TEAL = [23, 100, 95];
const IVORY = [243, 238, 232];

const regions = {
  mark: { left: 450, top: 175, width: 550, height: 555 },
  wordmark: { left: 180, top: 728, width: 1090, height: 200 },
};

async function keyed(region, recolorTealTo) {
  const { data, info } = await sharp(SRC).extract(region).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const dist = Math.hypot(r - BG[0], g - BG[1], b - BG[2]);
    const a = Math.max(0, Math.min(1, (dist - 18) / 70));
    data[i + 3] = Math.round(a * 255);
    const isCoral = r > 180 && g < 160;
    // Snap ink to the exact brand colour so edges stay clean.
    const ink = isCoral ? [255, 104, 69] : recolorTealTo;
    data[i] = ink[0]; data[i + 1] = ink[1]; data[i + 2] = ink[2];
  }
  return sharp(data, { raw: info }).trim({ threshold: 1 }).png();
}

for (const [name, region] of Object.entries(regions)) {
  await (await keyed(region, TEAL)).toFile(path.join(OUT, `${name}.png`));
  await (await keyed(region, IVORY)).toFile(path.join(OUT, `${name}-light.png`));
}
const markBuf = await (await keyed(regions.mark, TEAL)).toBuffer();
await sharp(markBuf).resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(path.join(OUT, 'favicon.png'));
await sharp(markBuf).resize(160, 160, { fit: 'contain', background: { r: 243, g: 238, b: 232, alpha: 1 } }).extend({ top: 10, bottom: 10, left: 10, right: 10, background: '#F3EEE8' }).png().toFile(path.join(OUT, 'apple-touch-icon.png'));
await sharp(SRC).resize(1200, 630, { fit: 'contain', background: '#F3EEE8' }).jpeg({ quality: 85 }).toFile(path.join(OUT, 'og-image.jpg'));
console.log('logo assets written');
