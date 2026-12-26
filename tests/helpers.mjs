import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const read = (file) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
export const siteContent = () => read('src/data/content.json');
export const siteMedia = () => read('src/data/media.json');

export const picture = (width, height, color = '#336699') => sharp({ create: { width, height, channels: 3, background: color } }).jpeg().toBuffer();

const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
/** A 200 x 100 mark in the middle of a canvas. background: a colour, or null for transparent. */
export const mark = (color, background) =>
  sharp({ create: { width: 400, height: 200, channels: 4, background: background || CLEAR } })
    .composite([{ input: { create: { width: 200, height: 100, channels: 4, background: color } }, left: 100, top: 50 }])
    .png()
    .toBuffer();
