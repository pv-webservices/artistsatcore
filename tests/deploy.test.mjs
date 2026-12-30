import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { FTPError } from 'basic-ftp';
import { MANIFEST, planDeploy, sync } from '../scripts/deploy-cpanel.mjs';

const missing = () => new FTPError({ code: 550, message: '550 No such file' });

/** An FTP server in memory. failAfter: the connection drops at that upload. */
function fakeServer(start) {
  const files = new Map(Object.entries(start));
  const sent = [];
  const connect = ({ failAfter = Infinity } = {}) => {
    let count = 0;
    return {
      pwd: async () => '/',
      cd: async () => {},
      ensureDir: async () => {},
      size: async (name) => { if (!files.has(name.slice(1))) throw missing(); return 1; },
      downloadTo: async (sink, name) => {
        if (!files.has(name.slice(1))) throw missing();
        await new Promise((done) => { sink.end(files.get(name.slice(1)), done); });
        return { code: 226 };
      },
      uploadFrom: async (source, name) => {
        count += 1;
        if (count > failAfter) throw new Error('dropped');
        files.set(name.slice(1), typeof source === 'string' ? await readFile(source, 'utf8') : Buffer.concat(await source.toArray()).toString());
      },
      rename: async (from, to) => { files.set(to.slice(1), files.get(from.slice(1))); files.delete(from.slice(1)); sent.push(to.slice(1)); },
      remove: async (name) => { if (!files.delete(name.slice(1))) throw missing(); },
    };
  };
  return { files, sent, connect };
}

async function site(t, files) {
  const dir = await mkdtemp(path.join(tmpdir(), 'deploy-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(dir, name)), { recursive: true });
    await writeFile(path.join(dir, name), text);
  }
  return dir;
}
const V1 = { 'index.html': 'one', 'version.json': '1', 'assets/a.js': 'a', '.htaccess': 'rules' };
const V2 = { 'index.html': 'two', 'version.json': '2', 'assets/b.js': 'b', '.htaccess': 'rules' };
const CPANEL = { 'index.html': 'old', 'php.ini': 'ini', '.well-known/x': 'x', 'api/admin/.htaccess': 'node' };

test('pages go up after their files, and version.json last', () => {
  const { upload } = planDeploy({ 'version.json': '1', 'index.html': '1', 'a/index.html': '1', 'media/z.webp': '1', same: '1' }, { same: '1' });
  assert.deepEqual(upload, ['media/z.webp', 'a/index.html', 'index.html', 'version.json']);
});

test('names from the server that climb out of the folder are never deleted', () => {
  const names = ['../x', '/etc/x', 'a/../../x', 'a//b', 'a\\b', 'a\r\nDELE b', MANIFEST, 'old.html'];
  assert.deepEqual(planDeploy({}, Object.fromEntries(names.map((n) => [n, '1']))).remove, ['old.html']);
});

test('a deploy sends what changed, removes its own old files and leaves cPanel files alone', async (t) => {
  const { files, sent, connect } = fakeServer(CPANEL);
  assert.deepEqual(await sync(connect(), await site(t, V1)), { uploaded: 4, removed: 0 });
  assert.deepEqual(await sync(connect(), await site(t, V1)), { uploaded: 0, removed: 0 });
  sent.length = 0;
  assert.deepEqual(await sync(connect(), await site(t, V2)), { uploaded: 3, removed: 1 });
  assert.deepEqual(sent, [MANIFEST, 'assets/b.js', 'index.html', 'version.json', MANIFEST]);
  files.delete(MANIFEST);
  assert.deepEqual(Object.fromEntries(files), { ...CPANEL, ...V2 });
});

test('after a dropped upload, going back to the old version still restores every file', async (t) => {
  const { files, connect } = fakeServer(CPANEL);
  await sync(connect(), await site(t, V1));
  await assert.rejects(async () => sync(connect({ failAfter: 3 }), await site(t, V2)), /dropped/);
  assert.equal(files.get('index.html'), 'two');
  await sync(connect(), await site(t, V1));
  [MANIFEST, 'version.json.uploading'].forEach((name) => files.delete(name));
  assert.deepEqual(Object.fromEntries(files), { ...CPANEL, ...V1 });
});

test('a login that starts in the wrong folder, or a folder without a built site, is refused before anything is sent', async (t) => {
  const wrong = fakeServer({ 'other.txt': '' });
  await assert.rejects(async () => sync(wrong.connect(), await site(t, V1)), /public_html/);
  const right = fakeServer(CPANEL);
  await assert.rejects(async () => sync(right.connect(), await site(t, { 'a.txt': '' })), /built site/);
  assert.deepEqual([...wrong.sent, ...right.sent], []);
});
