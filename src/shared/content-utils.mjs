/** Small pure helpers shared by the site build, the admin panel (browser) and the admin API (server). */

export const slugify = (s) =>
  String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '');

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
export const splitPath = (path) => {
  const keys = String(path).split('.');
  if (keys.some((k) => BLOCKED_KEYS.has(k))) throw new Error('Invalid path');
  return keys;
};

export const getIn = (obj, path) => splitPath(path).reduce((o, k) => (o == null ? undefined : o[k]), obj);

/** Returns a copy of obj with the value at path replaced. Untouched branches are shared, nothing is mutated. */
export function setIn(obj, path, value) {
  const [key, ...rest] = Array.isArray(path) ? path : splitPath(path);
  const next = rest.length ? setIn(obj?.[key] ?? {}, rest, value) : value;
  if (Array.isArray(obj)) return obj.map((item, i) => (i === Number(key) ? next : item));
  return { ...obj, [key]: next };
}

const YT_ID = /^[\w-]{11}$/;
/** Accepts a YouTube link in any common form, or the bare id. Returns '' when there is no valid id. */
export function youtubeId(input) {
  const s = String(input || '').trim();
  if (YT_ID.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/);
  return m ? m[1] : '';
}

/** Links an editor may use. Anything else (javascript:, data:) is refused. */
export const isSafeHref = (href) => /^(\/(?![/\\])|#|https?:\/\/|mailto:|tel:)[^\s"'<>\\]*$/i.test(String(href));

export const isEmail = (s) => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(String(s));

/** Files in /media that belong to one image. Used to delete an image and to keep the optimizer from removing uploads. */
export function mediaFiles(m) {
  const own = [m.ink, m.light, m.png, m.small, m.large, m.share].filter(Boolean).map((f) => (f.startsWith('/') ? f : `/media/${f}`));
  if (m.logo) own.push(`/media/${m.slug}.webp`);
  else (m.widths || []).forEach((w) => own.push(`/media/${m.slug}-${w}.webp`));
  return own.filter((f) => f.startsWith('/media/')).map((f) => f.slice('/media/'.length));
}

/** Every image id the content refers to, with the paths that use it. */
export function mediaUsage(content, media) {
  const used = {};
  const walk = (node, path) => {
    if (typeof node === 'string') {
      if (Object.hasOwn(media, node)) used[node] = [...(used[node] || []), path];
      return;
    }
    if (node && typeof node === 'object') Object.entries(node).forEach(([k, v]) => walk(v, path ? `${path}.${k}` : k));
  };
  walk(content, '');
  return used;
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Puts one person's edits on top of what someone else published meanwhile. Fields only they changed come in; where
 * both changed the same field or list, `mine` wins.
 */
export function mergeChanges(origin, mine, theirs) {
  if (same(mine, origin)) return theirs;
  if (same(theirs, origin)) return mine;
  if (![origin, mine, theirs].every(isObject)) return mine;
  return Object.fromEntries(Object.keys({ ...theirs, ...mine }).map((k) => [k, mergeChanges(origin[k], mine[k], theirs[k])]));
}

/** Follows a renamed film, filter or section to everywhere that points at it. */
export function renameKey(content, listPath, from, to) {
  const swap = (v) => (v === from ? to : v);
  if (listPath === 'films') {
    const { hero, latest } = content.home;
    return { ...content, home: { ...content.home, latest: { ...latest, films: latest.films.map(swap) }, hero: { ...hero, stills: hero.stills.map((s) => ({ ...s, slug: swap(s.slug) })) } } };
  }
  if (listPath === 'work.filters') return { ...content, films: content.films.map((f) => ({ ...f, cats: f.cats.map(swap) })) };
  if (listPath === 'work.groups') return { ...content, films: content.films.map((f) => ({ ...f, group: swap(f.group) })) };
  return content;
}

/** Takes a deleted film out of the home page lists that show it. */
export function dropFilm(content, slug) {
  const { hero, latest } = content.home;
  return { ...content, home: { ...content.home, latest: { ...latest, films: latest.films.filter((s) => s !== slug) }, hero: { ...hero, stills: hero.stills.filter((s) => s.slug !== slug) } } };
}
