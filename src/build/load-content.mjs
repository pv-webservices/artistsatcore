/** Reads the content and image list from disk (Node only: build, dev server). */
import { readFileSync } from 'node:fs';
import path from 'node:path';

export const CONTENT_FILE = 'src/data/content.json';
export const MEDIA_FILE = 'src/data/media.json';

const readJson = (root, file) => JSON.parse(readFileSync(path.join(root, file), 'utf8'));

export const loadContent = (root = '.') => ({ content: readJson(root, CONTENT_FILE), media: readJson(root, MEDIA_FILE) });
