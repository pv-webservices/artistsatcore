/** Turns an uploaded picture into the same responsive files the site's own images use. */
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { slugify } from '../../src/shared/content-utils.mjs';

const INK = [17, 17, 17];
const WHITE = [255, 255, 255];
const MAX_PIXELS = 60_000_000;
const FORMATS = new Set(['jpeg', 'png', 'webp', 'gif', 'avif', 'heif']);
const MEDIA_DIR = 'static/media';

/** A problem with the picture itself, safe to show to the editor. */
export class ImageError extends Error {}

const webp = (img, quality) => img.webp({ quality, effort: 4, smartSubsample: true }).toBuffer();
const jpeg = (img, quality = 82) => img.flatten({ background: '#ffffff' }).jpeg({ quality, mozjpeg: true }).toBuffer();
const dataUrl = (buffer, type) => `data:image/${type};base64,${buffer.toString('base64')}`;

async function open(buffer) {
  let meta;
  try {
    meta = await sharp(buffer, { limitInputPixels: MAX_PIXELS }).metadata();
  } catch {
    throw new ImageError('This file could not be read as a picture. Use a JPG, PNG or WebP file.');
  }
  if (!FORMATS.has(meta.format)) throw new ImageError('Use a JPG, PNG or WebP file.');
  try {
    // Baked in once, so rotation from phone cameras is applied and later steps see the real width and height.
    const { data, info } = await sharp(buffer, { limitInputPixels: MAX_PIXELS }).rotate().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
    const raw = { width: info.width, height: info.height, channels: info.channels };
    return { img: () => sharp(data, { raw, limitInputPixels: MAX_PIXELS }), w: info.width, h: info.height };
  } catch {
    throw new ImageError('This picture is damaged or too large. Save it again as a JPG and retry.');
  }
}

const tooSmall = (min, w, h) => new ImageError(`This picture is too small (${w} x ${h}). Use one at least ${min} pixels wide.`);

async function photo({ img, w, h }, id, { widths, quality, min, share }) {
  if (w < min) throw tooSmall(min, w, h);
  const top = Math.min(w, widths.at(-1));
  const sizes = [...new Set([...widths.filter((x) => x < top), top])];
  const [shared, preview, ...files] = await Promise.all([
    share ? jpeg(img().resize({ width: 1200, withoutEnlargement: true })) : null,
    webp(img().resize({ width: 900, withoutEnlargement: true }), 70),
    ...sizes.map(async (x) => ({ name: `${id}-${x}.webp`, data: await webp(img().resize({ width: x }), quality) })),
  ]);
  const shareName = `${id}-share.jpg`;
  return {
    entry: { slug: id, w, h, widths: sizes, ...(shared ? { share: shareName } : {}) },
    files: [...files, ...(shared ? [{ name: shareName, data: shared }] : [])],
    preview: dataUrl(preview, 'webp'),
  };
}

const luminance = (d, i) => (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255;

/**
 * Works out how solid each pixel of a one-colour version should be, 0 to 1.
 * No transparency: the corner colour is the background. White or pale marks: brightness is the shape.
 * Dark or coloured marks: the shape is what is there, with white details inside it left open.
 */
function markMask(data) {
  const count = data.length / 4;
  const visible = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 128) visible.push(luminance(data, i));
  if (!visible.length) throw new ImageError('This logo looks empty. Use a PNG with a clear background.');
  const mask = new Float32Array(count);
  if (visible.length > count * 0.99) {
    const background = luminance(data, 0);
    let peak = 0;
    for (let p = 0; p < count; p += 1) { mask[p] = Math.abs(luminance(data, p * 4) - background); peak = Math.max(peak, mask[p]); }
    if (peak < 0.1) throw new ImageError('This logo has no contrast with its background. Use a PNG with a clear background.');
    return mask.map((v) => (v / peak < 0.06 ? 0 : v / peak));
  }
  const isPale = visible.reduce((a, b) => a + b, 0) / visible.length > 0.6;
  for (let p = 0; p < count; p += 1) {
    const lum = luminance(data, p * 4);
    mask[p] = (data[p * 4 + 3] / 255) * (isPale ? lum : Math.min(1, (1 - lum) / 0.5));
  }
  return mask;
}

/** The mark in one solid colour, trimmed to its edges. */
async function solidMark({ img }, rgb, maxWidth) {
  const { data, info } = await img().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const mask = markMask(data);
  const out = Buffer.alloc(data.length);
  mask.forEach((v, p) => out.set([...rgb, Math.round(v * 255)], p * 4));
  const solid = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  // Trimmed on transparency alone, so every colour version comes out the same size.
  const trimmed = await sharp(solid).trim({ background: { r: rgb[0], g: rgb[1], b: rgb[2], alpha: 0 }, threshold: 1 }).png().toBuffer();
  return sharp(trimmed).resize({ width: maxWidth, withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
}

const markWebp = (data) => sharp(data).webp({ quality: 92, alphaQuality: 100 }).toBuffer();

async function clientLogo(source, id) {
  const { data, info } = await solidMark(source, INK, 480);
  const file = await markWebp(data);
  return { entry: { slug: id, w: info.width, h: info.height, widths: [info.width], logo: true }, files: [{ name: `${id}.webp`, data: file }], preview: dataUrl(file, 'webp') };
}

async function siteLogo(source, id) {
  const [ink, light] = await Promise.all([solidMark(source, INK, 480), solidMark(source, WHITE, 480)]);
  const [inkFile, lightFile] = await Promise.all([markWebp(ink.data), markWebp(light.data)]);
  return {
    entry: { kind: 'brand', w: ink.info.width, h: ink.info.height, ink: `/media/${id}-ink.webp`, light: `/media/${id}-light.webp`, png: `/media/${id}.png` },
    files: [{ name: `${id}-ink.webp`, data: inkFile }, { name: `${id}-light.webp`, data: lightFile }, { name: `${id}.png`, data: ink.data }],
    preview: dataUrl(inkFile, 'webp'),
    previewLight: dataUrl(lightFile, 'webp'),
  };
}

async function siteIcon({ img, w, h }, id) {
  if (Math.min(w, h) < 180) throw tooSmall(180, w, h);
  const at = (size) => img().resize(size, size, { fit: 'cover' }).png().toBuffer();
  const [small, large] = await Promise.all([at(32), at(180)]);
  return {
    entry: { kind: 'icon', w: 180, h: 180, small: `/media/${id}-32.png`, large: `/media/${id}-180.png` },
    files: [{ name: `${id}-32.png`, data: small }, { name: `${id}-180.png`, data: large }],
    preview: dataUrl(large, 'png'),
  };
}

async function sharePicture({ img, w, h }, id) {
  if (w < 600) throw tooSmall(600, w, h);
  const file = await jpeg(img().resize(1200, 630, { fit: 'cover' }));
  return { entry: { kind: 'share', w: 1200, h: 630, share: `/media/${id}.jpg` }, files: [{ name: `${id}.jpg`, data: file }], preview: dataUrl(file, 'jpeg') };
}

const KINDS = {
  cover: (s, id) => photo(s, id, { widths: [640, 1024, 1600, 1920], quality: 84, min: 640, share: true }),
  photo: (s, id) => photo(s, id, { widths: [480, 960, 1600], quality: 78, min: 400, share: false }),
  logo: clientLogo,
  brand: siteLogo,
  icon: siteIcon,
  share: sharePicture,
};
export const isImageKind = (kind) => Object.hasOwn(KINDS, kind);

/**
 * @returns {Promise<{id: string, entry: object, files: {path: string, data: Buffer}[], preview: string, previewLight?: string}>}
 * id is the key for media.json. The same picture uploaded twice gets the same id.
 */
export async function processImage(buffer, kind, originalName) {
  const hash = createHash('sha256').update(kind).update(buffer).digest('hex').slice(0, 10);
  const base = slugify(String(originalName || '').replace(/\.[a-z0-9]+$/i, '')).slice(0, 40).replace(/-$/, '') || 'image';
  const id = `up-${base}-${hash}`;
  const { entry, files, ...previews } = await KINDS[kind](await open(buffer), id);
  return { id, entry: { ...entry, uploaded: true }, files: files.map(({ name, data }) => ({ path: `${MEDIA_DIR}/${name}`, data })), ...previews };
}
