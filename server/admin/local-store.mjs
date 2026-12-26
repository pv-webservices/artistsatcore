/** Same interface as the GitHub store, for `npm run dev`: saves straight to the project files. Never used on Vercel. */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import path from 'node:path';
import { CONTENT_FILE, MEDIA_FILE } from '../../src/build/load-content.mjs';
import { writeFilmEntries } from '../../src/build/film-entries.mjs';
import { ConflictError } from './github-store.mjs';

const sha = (data) => createHash('sha1').update(data).digest('hex');

export function createLocalStore(root) {
  const cache = path.join(root, 'node_modules', '.cache', 'aac-admin');
  const at = (file) => path.join(root, file);
  const versions = path.join(cache, 'versions');

  async function read() {
    const [content, media] = await Promise.all([CONTENT_FILE, MEDIA_FILE].map((f) => readFile(at(f), 'utf8')));
    return { content: JSON.parse(content), media: JSON.parse(media), base: `${sha(content)}.${sha(media)}`, commit: 'local', raw: content };
  }
  return {
    read,
    async putFile(file, data) {
      const id = sha(data);
      await mkdir(cache, { recursive: true });
      await writeFile(path.join(cache, id), data);
      return { path: file, sha: id };
    },
    async commit({ files, texts, deletions, base, message }) {
      const current = await read();
      if (current.base !== base) throw new ConflictError();
      await mkdir(versions, { recursive: true });
      const id = `${Date.now()}`;
      await writeFile(path.join(versions, `${id}.json`), JSON.stringify({ message: `Before: ${message.split('\n')[0]}`, content: current.content }));
      await Promise.all(files.map(async (f) => writeFile(at(f.path), await readFile(path.join(cache, f.sha)))));
      await Promise.all(Object.entries(texts).map(([file, text]) => writeFile(at(file), text)));
      await Promise.all(deletions.map((file) => rm(at(file), { force: true })));
      const next = await read();
      writeFilmEntries(root, next.content.films);
      return { commit: 'local', base: next.base };
    },
    async history() {
      const names = await readdir(versions).catch(() => []);
      return Promise.all(names.sort().reverse().slice(0, 30).map(async (n) => {
        const { message } = JSON.parse(await readFile(path.join(versions, n), 'utf8'));
        const id = n.replace('.json', '');
        return { id, date: new Date(Number(id)).toISOString(), message };
      }));
    },
    async version(id) {
      if (!/^\d+$/.test(id)) throw new Error('Unknown version');
      return JSON.parse(await readFile(path.join(versions, `${id}.json`), 'utf8')).content;
    },
  };
}
