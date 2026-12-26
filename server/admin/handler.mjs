/**
 * The admin API. One web-standard function: Request in, Response out. On Vercel it is api/admin.js, in dev Vite runs it.
 * Everything except login needs a session. Changes also need the X-Admin header, which other sites cannot send.
 */
import { checkLogin, createSession, createThrottle, parseUsers, readSession, sessionCookie, sign, verify } from './auth.mjs';
import { ConflictError } from './github-store.mjs';
import { ImageError, isImageKind, processImage } from './images.mjs';
import { CONTENT_FILE, MEDIA_FILE } from '../../src/build/load-content.mjs';
import { validateContent } from '../../src/shared/validate.mjs';
import { mediaFiles, mediaUsage } from '../../src/shared/content-utils.mjs';
import { applyContent } from '../../src/build/site-data.mjs';
import { PAGE_IDS, pageBody, pageHtmlHead, filmBody, filmHead } from '../../src/build/compose.mjs';

const MAX_UPLOAD = 4_300_000; // Vercel refuses request bodies over 4.5 MB
const MAX_JSON = 3_000_000;
const MIN_SECRET = 32;
const throttle = createThrottle();

/** An answer for the editor: message is shown as is. */
class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    Object.assign(this, { status, extra });
  }
}

const json = (data, { status = 200, headers = {} } = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });

const textOf = (content) => `${JSON.stringify(content, null, 2)}\n`;
const mediaText = (media) => JSON.stringify(Object.fromEntries(Object.entries(media).sort(([a], [b]) => a.localeCompare(b))), null, 1);

async function readBody(request, max) {
  if (Number(request.headers.get('content-length') || 0) > max) throw new HttpError(413, 'This is too large to send.');
  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > max) throw new HttpError(413, 'This is too large to send.');
  return body;
}
async function readJson(request) {
  try {
    const data = JSON.parse((await readBody(request, MAX_JSON)).toString('utf8'));
    if (data && typeof data === 'object') return data;
  } catch (err) {
    if (err instanceof HttpError) throw err;
  }
  throw new HttpError(400, 'The request could not be read.');
}

/** Renders every page once. Whatever would break the site's build is caught here, before anything is saved. */
function assertRenders(content, media) {
  applyContent(content, media);
  PAGE_IDS.forEach((page) => { pageHtmlHead({ page }); pageBody({ page }); });
  content.films.forEach(({ slug }) => { filmHead({ slug }); filmBody({ slug }); });
}

async function login(request, { users, secret, secure, ip }) {
  const { email, password } = await readJson(request);
  const keys = [`ip:${ip}`, `user:${String(email).toLowerCase().slice(0, 200)}`];
  if (keys.some((k) => throttle.blocked(k))) throw new HttpError(429, 'Too many tries. Wait 15 minutes, then try again.');
  const user = await checkLogin(users, email, password);
  if (!user) {
    keys.forEach((k) => throttle.fail(k));
    throw new HttpError(401, 'That email and password do not match.');
  }
  keys.forEach((k) => throttle.clear(k));
  return json({ email: user }, { headers: { 'Set-Cookie': sessionCookie(createSession(secret, users, user), { secure }) } });
}

async function upload(request, { store, secret, url }) {
  const kind = url.searchParams.get('kind');
  if (!isImageKind(kind)) throw new HttpError(400, 'Unknown image type.');
  const body = await readBody(request, MAX_UPLOAD);
  const name = url.searchParams.get('name') || '';
  const { id, entry, files, preview, previewLight } = await processImage(body, kind, name);
  const saved = await Promise.all(files.map((f) => store.putFile(f.path, f.data)));
  // The ticket proves at publish time that these files came out of processImage and were not made up by a caller.
  return json({ id, entry, preview, previewLight, ticket: sign(secret, 'upload', { id, entry, files: saved }) });
}

function readTickets(tickets, secret) {
  return (Array.isArray(tickets) ? tickets : []).map((t) => {
    const data = verify(secret, 'upload', t);
    if (!data) throw new HttpError(400, 'One of the new images could not be checked. Upload it again.');
    return data;
  });
}

const summary = (text) => String(text || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 120);

async function publish(request, { store, secret, session }) {
  const { content, base, tickets, deletions, note } = await readJson(request);
  const current = await store.read();
  if (current.base !== base) throw new ConflictError();

  const uploads = readTickets(tickets, secret);
  const withUploads = { ...current.media, ...Object.fromEntries(uploads.map((u) => [u.id, u.entry])) };
  const result = validateContent(content, withUploads, current.content);
  if (result.errors.length) throw new HttpError(422, 'Some fields need fixing before this can go live.', { errors: result.errors });

  const usage = mediaUsage(result.content, withUploads);
  const wanted = (Array.isArray(deletions) ? deletions : []).filter((id) => Object.hasOwn(current.media, id));
  const inUse = wanted.find((id) => usage[id]);
  if (inUse) throw new HttpError(422, 'An image you deleted is still used on the site.', { errors: [{ path: usage[inUse][0], message: 'Choose another image here.' }] });
  // Uploads that ended up unused are left out, so replaced drafts do not pile up.
  const kept = uploads.filter((u) => usage[u.id]);
  const media = Object.fromEntries(Object.entries(withUploads).filter(([id]) => !wanted.includes(id) && (Object.hasOwn(current.media, id) || usage[id])));

  const texts = { [CONTENT_FILE]: textOf(result.content), [MEDIA_FILE]: mediaText(media) };
  if (texts[CONTENT_FILE] === textOf(current.content) && texts[MEDIA_FILE] === mediaText(current.media)) return json({ unchanged: true, base });
  assertRenders(result.content, media);

  const stillNeeded = new Set(Object.values(media).flatMap(mediaFiles));
  const message = `content: ${summary(note) || 'update the site'}\n\nPublished from the admin panel by ${session.email.split('@')[0]}.`;
  const saved = await store.commit({
    files: kept.flatMap((u) => u.files),
    texts,
    deletions: wanted.flatMap((id) => mediaFiles(current.media[id])).filter((f) => !stillNeeded.has(f)).map((f) => `static/media/${f}`),
    base,
    message,
  });
  return json({ ...saved, content: result.content, media });
}

async function version({ store, url }) {
  const id = url.searchParams.get('id') || '';
  if (!/^[0-9a-f]{5,64}$/.test(id)) throw new HttpError(400, 'Unknown version.');
  return json({ content: await store.version(id) });
}

const ROUTES = {
  'GET content': async (_, { store, session }) => {
    const { content, media, base } = await store.read();
    return json({ content, media, base, email: session.email });
  },
  'GET history': async (_, { store }) => json({ versions: await store.history() }),
  'GET version': (_, ctx) => version(ctx),
  'POST upload': upload,
  'POST publish': publish,
  'POST logout': async (_, { secure }) => json({ ok: true }, { headers: { 'Set-Cookie': sessionCookie('', { secure, maxAge: 0 }) } }),
};

function respondToError(err) {
  if (err instanceof ConflictError) return json({ error: 'Someone else published changes while you were editing.', conflict: true }, { status: 409 });
  if (err instanceof HttpError) return json({ error: err.message, ...err.extra }, { status: err.status });
  if (err instanceof ImageError) return json({ error: err.message }, { status: 422 });
  console.error('admin api:', err);
  if (err.status === 401 || err.status === 403 || err.status === 404) {
    return json({ error: 'The site’s GitHub access is not working. Ask your developer to check GITHUB_TOKEN.' }, { status: 502 });
  }
  return json({ error: 'Something went wrong on our side. Your changes are still here. Try again in a minute.' }, { status: 500 });
}

/**
 * @param {{env: Record<string, string|undefined>, createStore: () => object, secure?: boolean}} options
 * @returns {(request: Request) => Promise<Response>}
 */
export function createAdminHandler({ env, createStore, secure = true }) {
  const users = parseUsers(env.ADMIN_USERS);
  const secret = env.SESSION_SECRET || '';
  const isReady = users.size > 0 && secret.length >= MIN_SECRET;

  return async function handle(request) {
    try {
      if (!isReady) throw new HttpError(503, 'The admin panel is not set up yet. Add ADMIN_USERS and SESSION_SECRET (see the README).');
      const url = new URL(request.url, 'http://localhost');
      const action = url.searchParams.get('action') || '';
      if (request.method !== 'GET' && request.headers.get('x-admin') !== '1') throw new HttpError(403, 'Not allowed.');
      const ip = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
      const ctx = { users, secret, secure, ip, url };
      if (request.method === 'POST' && action === 'login') return await login(request, ctx);

      const session = readSession(secret, users, request.headers.get('cookie'));
      if (!session) throw new HttpError(401, 'Please sign in again.');
      const key = `${request.method} ${action}`;
      if (!Object.hasOwn(ROUTES, key)) throw new HttpError(404, 'Not found.');
      return await ROUTES[key](request, { ...ctx, session, store: createStore() });
    } catch (err) {
      return respondToError(err);
    }
  };
}
