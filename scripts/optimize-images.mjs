#!/usr/bin/env node
/**
 * Converts the client's original assets (public/) and AI masters (assets-src/generated/)
 * into responsive WebP files in static/media, and writes src/data/media.json for the templates.
 * - Film stills: letterbox bars are detected and trimmed automatically. No grading is applied.
 * - Logos: recoloured to one ink colour, kept as alpha WebP, trimmed to content.
 * - Images uploaded in the admin panel, and the site logo, icon and share picture entries, are kept as they are.
 * - Files in static/media that no source produces any more are removed.
 */
import { mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { MEDIA_SOURCES } from './media-sources.mjs';
import { mediaFiles } from '../src/shared/content-utils.mjs';

const ROOT = path.resolve('.');
const OUT = path.join(ROOT, 'static', 'media');
const MANIFEST = path.join(ROOT, 'src', 'data', 'media.json');
const INK = [17, 17, 17];

/** Entries this script does not produce from MEDIA_SOURCES: admin uploads (uploaded) and brand assets (kind). */
async function keptEntries() {
  const current = JSON.parse(await readFile(MANIFEST, 'utf8').catch(() => '{}'));
  return Object.fromEntries(Object.entries(current).filter(([, m]) => m.uploaded || m.kind));
}

const slug = (name) =>
  name.toLowerCase().replace(/\.(png|jpe?g|webp)$/, (m) => (m === '.png' ? '-p' : m === '.jpeg' ? '-e' : ''))
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Finds rows of near-black letterboxing at the top and bottom of a frame. */
async function letterboxCrop(img) {
  const { data, info } = await img.clone().greyscale().resize({ width: 200 }).raw().toBuffer({ resolveWithObject: true });
  const rowMean = (y) => {
    let s = 0;
    for (let x = 0; x < info.width; x += 1) s += data[y * info.width + x];
    return s / info.width;
  };
  const isBar = (y) => rowMean(y) < 14;
  let top = 0;
  while (top < info.height / 3 && isBar(top)) top += 1;
  let bottom = info.height - 1;
  while (bottom > (info.height * 2) / 3 && isBar(bottom)) bottom -= 1;
  const scale = (await img.metadata()).height / info.height;
  const cutTop = top > 1 ? Math.ceil((top + 1) * scale) : 0;
  const cutBottom = info.height - 1 - bottom > 1 ? Math.ceil((info.height - bottom) * scale) : 0;
  return { cutTop, cutBottom };
}

async function processPhoto(srcPath, name, { widths = [480, 960, 1600], trimBars = false, quality = 78, share = false }) {
  let img = sharp(srcPath, { failOn: 'none' }).rotate();
  const meta = await img.metadata();
  let { width, height } = meta;
  if (trimBars) {
    const { cutTop, cutBottom } = await letterboxCrop(img);
    if (cutTop + cutBottom > 0) {
      height = height - cutTop - cutBottom;
      img = sharp(await img.extract({ left: 0, top: cutTop, width, height }).toBuffer());
    }
  }
  const s = slug(name);
  const usable = widths.filter((w) => w <= width);
  if (!usable.length || usable[usable.length - 1] < Math.min(width, widths[widths.length - 1])) usable.push(Math.min(width, widths[widths.length - 1]));
  const outWidths = [...new Set(usable)].sort((a, b) => a - b);
  await Promise.all(
    outWidths.map((w) =>
      img.clone().resize({ width: w, withoutEnlargement: true, kernel: 'lanczos3' })
        .webp({ quality, effort: 5, smartSubsample: true })
        .toFile(path.join(OUT, `${s}-${w}.webp`)),
    ),
  );
  if (!share) return { slug: s, w: width, h: height, widths: outWidths };
  // JPEG copy for link previews and Google video results: some apps don't read WebP there.
  const shareFile = `${s}-share.jpg`;
  await img.clone().resize({ width: 1200 }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(OUT, shareFile));
  return { slug: s, w: width, h: height, widths: outWidths, share: shareFile };
}

/** Recolours a light-on-transparent mark to one solid ink colour, keeping its shape (alpha x brightness). */
async function inkMark(input, rgb = INK) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const lum = (data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722) / 255;
    out[i] = rgb[0];
    out[i + 1] = rgb[1];
    out[i + 2] = rgb[2];
    out[i + 3] = Math.round(data[i + 3] * lum);
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function processLogo(srcPath, name, { width = 480 }) {
  const s = slug(name);
  const inked = await inkMark(await sharp(srcPath).png().toBuffer());
  const trimmedBuf = await sharp(inked).trim({ threshold: 1 }).png().toBuffer();
  const { width: tw } = await sharp(trimmedBuf).metadata();
  const outFile = path.join(OUT, `${s}.webp`);
  await sharp(trimmedBuf).resize({ width: Math.min(width, tw), withoutEnlargement: true })
    .webp({ quality: 92, alphaQuality: 100 }).toFile(outFile);
  const { width: w, height: h } = await sharp(outFile).metadata();
  return { slug: s, w, h, widths: [w], logo: true };
}

async function run() {
  await mkdir(OUT, { recursive: true });
  await mkdir(path.dirname(MANIFEST), { recursive: true });
  const manifest = await keptEntries();
  const genDir = path.join(ROOT, 'assets-src', 'generated');
  const generated = new Set(await readdir(genDir).catch(() => []));

  const jobs = MEDIA_SOURCES.map(async (item) => {
    const isGen = item.generated;
    const file = isGen ? `${item.name}.png` : item.file || item.name;
    if (isGen && !generated.has(file)) {
      console.warn(`missing generated master: ${file}`);
      return;
    }
    const src = isGen ? path.join(genDir, file) : path.join(ROOT, 'public', file);
    manifest[item.name] = item.logo ? await processLogo(src, item.name, item) : await processPhoto(src, isGen ? file : item.name, item);
  });
  await Promise.all(jobs);

  // Brand: the placeholder mark (final logo files are still to come) in white and in ink, plus favicons.
  const logoSrc = path.join(ROOT, 'public', 'A@c.png');
  const logo360 = await sharp(await sharp(logoSrc).trim().toBuffer()).resize({ width: 360 }).png().toBuffer();
  await sharp(logo360).webp({ quality: 95, alphaQuality: 100 }).toFile(path.join(OUT, 'logo.webp'));
  await sharp(logo360).png().toFile(path.join(OUT, 'logo.png'));
  await sharp(await inkMark(logo360)).webp({ quality: 95, alphaQuality: 100 }).toFile(path.join(OUT, 'logo-ink.webp'));
  const fav = path.join(ROOT, 'public', '1.png');
  await sharp(fav).resize(32, 32, { fit: 'contain', background: '#000' }).png().toFile(path.join(ROOT, 'static', 'favicon-32.png'));
  await sharp(fav).resize(180, 180, { fit: 'contain', background: '#000' }).png().toFile(path.join(ROOT, 'static', 'apple-touch-icon.png'));
  // Social share card: a text-free frame.
  await sharp(path.join(ROOT, 'public', 'Beyond-the-Call-of-Duty.png')).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 82 })
    .toFile(path.join(ROOT, 'static', 'og-image.jpg'));

  // Drop outputs that no source produces any more, so stale files are not deployed.
  const keep = new Set(['logo.webp', 'logo.png', 'logo-ink.webp', ...Object.values(manifest).flatMap(mediaFiles)]);
  const stale = (await readdir(OUT)).filter((f) => !keep.has(f));
  await Promise.all(stale.map((f) => rm(path.join(OUT, f))));
  if (stale.length) console.log(`removed ${stale.length} stale files`);

  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(MANIFEST, JSON.stringify(sorted, null, 1));
  console.log(`optimized ${Object.keys(sorted).length} assets -> static/media`);
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
