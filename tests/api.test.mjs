import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAdminHandler } from '../server/admin/handler.mjs';
import { createGithubStore } from '../server/admin/github-store.mjs';
import { hashPassword } from '../server/admin/auth.mjs';
import { setIn } from '../src/shared/content-utils.mjs';
import { picture, siteContent, siteMedia } from './helpers.mjs';

const EMAIL = 'editor@example.com';
const PASSWORD = 'a long test password';
const CONTENT = 'src/data/content.json';
const MEDIA = 'src/data/media.json';
const env = { ADMIN_USERS: `${EMAIL}=${await hashPassword(PASSWORD)}`, SESSION_SECRET: 'k'.repeat(40) };
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status });

/** Stands in for GitHub: enough of its API to read files, make a commit and move the branch. */
function fakeGithub() {
  const blobs = new Map();
  const put = (data) => {
    const sha = String(blobs.size + 1).padStart(40, '0');
    blobs.set(sha, data);
    return sha;
  };
  const repo = {
    blobs, head: 'c0', commits: [], pending: {}, rejectsPush: false,
    trees: { c0: { [CONTENT]: put(JSON.stringify(siteContent())), [MEDIA]: put(JSON.stringify(siteMedia())) } },
  };
  const makeTree = (data) => {
    const next = { ...repo.trees[data.base_tree] };
    data.tree.forEach((t) => {
      if (t.sha === null) delete next[t.path];
      else next[t.path] = t.sha || put(t.content);
    });
    const sha = `t${repo.commits.length + 1}`;
    repo.pending[sha] = { files: next, tree: data.tree };
    return reply({ sha }, 201);
  };
  const makeCommit = (data) => {
    const sha = `c${repo.commits.length + 1}`;
    repo.trees[sha] = repo.pending[data.tree].files;
    repo.commits.push({ ...data, tree: repo.pending[data.tree].tree });
    return reply({ sha }, 201);
  };
  const moveBranch = (data) => {
    if (repo.rejectsPush) return reply({ message: 'Update is not a fast forward' }, 422);
    assert.equal(data.force, false);
    repo.head = data.sha;
    return reply({});
  };
  const readFile = (path, ref) => {
    const sha = repo.trees[ref][path];
    return reply({ sha, content: Buffer.from(blobs.get(sha)).toString('base64') });
  };
  repo.fetch = async (url, { method, body }) => {
    const { pathname, searchParams } = new URL(url);
    const path = pathname.replace('/repos/o/r', '');
    const data = body && JSON.parse(body);
    if (path === '/git/ref/heads/main') return reply({ object: { sha: repo.head } });
    if (path.startsWith('/contents/')) return readFile(path.slice('/contents/'.length), searchParams.get('ref'));
    if (path === '/git/blobs') return reply({ sha: put(Buffer.from(data.content, 'base64')) }, 201);
    if (method === 'GET' && path.startsWith('/git/commits/')) return reply({ tree: { sha: path.slice('/git/commits/'.length) } });
    if (path === '/git/trees') return makeTree(data);
    if (path === '/git/commits') return makeCommit(data);
    if (method === 'PATCH') return moveBranch(data);
    return reply({ message: 'Not Found' }, 404);
  };
  return repo;
}

async function setup({ signIn = true } = {}) {
  const github = fakeGithub();
  const handle = createAdminHandler({ env, createStore: () => createGithubStore({ token: 't', repo: 'o/r', branch: 'main' }, github.fetch) });
  let cookie = '';
  const call = async (method, query, body, headers = {}) => {
    const payload = body && !(body instanceof Buffer) ? JSON.stringify(body) : body;
    const res = await handle(new Request(`http://x/api/admin/?${query}`, { method, body: payload, headers: { cookie, 'x-admin': '1', ...headers } }));
    return { status: res.status, data: await res.json(), headers: res.headers };
  };
  const login = (ip) => call('POST', 'action=login', { email: EMAIL, password: PASSWORD }, { 'x-real-ip': ip });
  if (signIn) cookie = (await login('setup')).headers.get('set-cookie').split(';')[0];
  return { call, github, login };
}

test('nothing but login works without a session', async () => {
  const { call } = await setup({ signIn: false });
  const calls = [['GET', 'content'], ['GET', 'history'], ['GET', 'version&id=abcdef'], ['POST', 'upload&kind=photo'], ['POST', 'publish'], ['POST', 'logout']];
  const results = await Promise.all(calls.map(([method, action]) => call(method, `action=${action}`, method === 'POST' ? {} : undefined)));
  assert.deepEqual(results.map((r) => r.status), calls.map(() => 401));
});

test('changes need the header other sites cannot send', async () => {
  const { call } = await setup();
  assert.equal((await call('POST', 'action=publish', {}, { 'x-admin': '' })).status, 403);
});

test('the session cookie is locked down', async () => {
  const { login } = await setup({ signIn: false });
  assert.match((await login('cookie')).headers.get('set-cookie'), /HttpOnly; SameSite=Strict; Max-Age=\d+; Secure/);
});

test('repeated wrong passwords are blocked', async () => {
  const { call } = await setup({ signIn: false });
  const guess = (i) => call('POST', 'action=login', { email: `guess${i}@example.com`, password: 'x' }, { 'x-real-ip': 'guesser' });
  const first = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map(guess));
  assert.ok(first.every((r) => r.status === 401));
  assert.equal((await guess(9)).status, 429);
});

test('an edit with a new image is published as one commit', async () => {
  const { call, github } = await setup();
  const { data: start } = await call('GET', 'action=content');
  const { data: up } = await call('POST', 'action=upload&kind=cover&name=new.jpg', await picture(1920, 1080));
  const content = setIn(setIn(start.content, 'films.0.img', up.id), 'films.0.title', 'Changed');
  const res = await call('POST', 'action=publish', { content, base: start.base, tickets: [up.ticket], deletions: [], note: 'new\ncover' });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  assert.equal(github.commits.length, 1);
  assert.match(github.commits[0].message, /^content: new cover\n\nPublished from the admin panel by editor\.$/);
  const files = github.trees[github.head];
  assert.equal(JSON.parse(github.blobs.get(files[CONTENT])).films[0].title, 'Changed');
  assert.ok(JSON.parse(github.blobs.get(files[MEDIA]))[up.id].uploaded);
  assert.ok(files[`static/media/${up.id}-1920.webp`]);
  assert.equal((await call('GET', 'action=content')).data.base, res.data.base);
});

test('publishing over someone else’s newer version is refused', async () => {
  const { call, github } = await setup();
  const { data: start } = await call('GET', 'action=content');
  const send = (from, sub) => call('POST', 'action=publish', { content: setIn(from.content, 'quote.sub', sub), base: from.base });
  assert.equal((await send(start, 'first')).status, 200);
  const second = await send(start, 'second');
  assert.deepEqual([second.status, second.data.conflict], [409, true]);
  const { data: now } = await call('GET', 'action=content');
  github.rejectsPush = true;
  assert.equal((await send(now, 'third')).status, 409);
});

test('invalid content, made-up images and in-use deletions are refused before anything is saved', async () => {
  const { call, github } = await setup();
  const { data: start } = await call('GET', 'action=content');
  const send = (change) => call('POST', 'action=publish', { content: start.content, base: start.base, ...change });
  const [invalid, forged, inUse] = await Promise.all([
    send({ content: setIn(start.content, 'films.0.title', '') }), send({ tickets: ['e30.fake'] }), send({ deletions: ['logo-dlf'] }),
  ]);
  assert.deepEqual([invalid.status, invalid.data.errors[0].path], [422, 'films.0.title']);
  assert.equal(forged.status, 400);
  assert.equal(inUse.status, 422);
  assert.equal(github.commits.length, 0);
});

test('no change makes no commit, and deleting an unused image removes its files', async () => {
  const { call, github } = await setup();
  const { data: start } = await call('GET', 'action=content');
  assert.equal((await call('POST', 'action=publish', { content: start.content, base: start.base })).data.unchanged, true);
  assert.equal(github.commits.length, 0);
  const { photos } = start.content.about.bts;
  const gone = photos[0].img;
  const content = setIn(start.content, 'about.bts.photos', photos.slice(1));
  assert.equal((await call('POST', 'action=publish', { content, base: start.base, deletions: [gone] })).status, 200);
  const removed = github.commits[0].tree.filter((t) => t.sha === null).map((t) => t.path);
  assert.deepEqual(removed, start.media[gone].widths.map((w) => `static/media/${start.media[gone].slug}-${w}.webp`));
});

test('a missing setup says so instead of failing', async () => {
  const res = await createAdminHandler({ env: {}, createStore: () => null })(new Request('http://x/api/admin/?action=content'));
  assert.equal(res.status, 503);
});
