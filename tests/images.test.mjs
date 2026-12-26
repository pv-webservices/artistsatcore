import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { ImageError, processImage } from '../server/admin/images.mjs';
import { mediaFiles } from '../src/shared/content-utils.mjs';
import { mark, picture } from './helpers.mjs';

const nameOf = (f) => f.path.replace('static/media/', '');
const isDark = (rgb) => rgb.every((v) => v < 30);

async function centre(data) {
  const { data: px, info } = await sharp(data).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * 4;
  return { rgb: [...px.subarray(at, at + 3)], alpha: px[at + 3], w: info.width, h: info.height };
}

test('a cover becomes four sizes and a link preview, and the list matches the files', async () => {
  const { id, entry, files, preview } = await processImage(await picture(2400, 1350), 'cover', 'My Föto (1).JPG');
  assert.match(id, /^up-my-foto-1-[0-9a-f]{10}$/);
  assert.deepEqual(entry.widths, [640, 1024, 1600, 1920]);
  assert.deepEqual(files.map(nameOf).sort(), mediaFiles(entry).sort());
  assert.match(preview, /^data:image\/webp;base64,/);
});

test('a small photo is never enlarged', async () => {
  const { entry } = await processImage(await picture(700, 500), 'photo', 'x.jpg');
  assert.deepEqual(entry.widths, [480, 700]);
});

test('rotation from a phone camera is applied', async () => {
  const sideways = await sharp(await picture(800, 600)).withMetadata({ orientation: 6 }).toBuffer();
  const { entry } = await processImage(sideways, 'photo', 'x.jpg');
  assert.deepEqual([entry.w, entry.h], [600, 800]);
});

const LOGOS = [
  ['dark on white', '#111111', '#ffffff'], ['white on black', '#ffffff', '#000000'],
  ['colour on transparent', '#c8102e', null], ['white on transparent', '#ffffff', null],
];
LOGOS.forEach(([label, color, background]) => {
  test(`a logo that is ${label} turns solid black and is trimmed`, async () => {
    const { files, entry } = await processImage(await mark(color, background), 'logo', 'logo.png');
    const c = await centre(files[0].data);
    assert.ok(isDark(c.rgb), `colour ${c.rgb}`);
    assert.ok(c.alpha > 220, `alpha ${c.alpha}`);
    assert.ok(Math.abs(c.w - 200) <= 2 && Math.abs(c.h - 100) <= 2, `${c.w}x${c.h}`);
    assert.equal(entry.logo, true);
  });
});

test('the site logo gets a black and a white version of the same size', async () => {
  const { files } = await processImage(await mark('#c8102e', null), 'brand', 'logo.png');
  const [ink, light] = await Promise.all(['-ink.', '-light.'].map((k) => centre(files.find((f) => f.path.includes(k)).data)));
  assert.ok(isDark(ink.rgb));
  assert.ok(light.rgb.every((v) => v > 240));
  assert.deepEqual([ink.w, ink.h], [light.w, light.h]);
});

test('files that are not usable pictures are refused with a reason', async () => {
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><rect width="9" height="9"/></svg>');
  const tiny = await picture(100, 100);
  const blank = await sharp({ create: { width: 50, height: 50, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
  const refused = [[Buffer.from('hello'), 'photo'], [svg, 'photo'], [tiny, 'cover'], [tiny, 'icon'], [blank, 'logo']];
  await Promise.all(refused.map(([data, kind]) => assert.rejects(processImage(data, kind, 'x'), ImageError)));
});
