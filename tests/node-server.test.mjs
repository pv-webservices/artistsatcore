import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createAdminServer } from '../server/admin/node-server.mjs';

async function withServer(handle, run) {
  const server = createAdminServer(handle).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test('node server passes the request on and returns status, cookie and body', async () => {
  const handle = async (request) => new Response(`${request.method} ${new URL(request.url).search} ${await request.text()}`, { status: 201, headers: { 'Set-Cookie': 'a=1; HttpOnly' } });
  await withServer(handle, async (base) => {
    const res = await fetch(`${base}/api/admin/?action=login`, { method: 'POST', body: 'hello' });
    assert.equal(res.status, 201);
    assert.equal(res.headers.get('set-cookie'), 'a=1; HttpOnly');
    assert.equal(await res.text(), 'POST ?action=login hello');
  });
});

test('node server does not believe an address the visitor made up', async () => {
  await withServer(async (request) => new Response(request.headers.get('x-real-ip')), async (base) => {
    const res = await fetch(base, { headers: { 'X-Real-IP': '6.6.6.6', 'X-Forwarded-For': '6.6.6.6, 203.0.113.9' } });
    assert.equal(await res.text(), '203.0.113.9');
  });
});

test('node server refuses bodies that are far too large', async () => {
  let called = false;
  await withServer(async () => { called = true; return new Response(); }, async (base) => {
    const res = await fetch(base, { method: 'POST', body: Buffer.alloc(5_100_000) }).catch(() => null);
    if (res) assert.equal(res.status, 413);
    assert.equal(called, false);
  });
});

test('node server answers 500 without details when the handler breaks', async (t) => {
  t.mock.method(console, 'error', () => {});
  await withServer(async () => { throw new Error('secret detail'); }, async (base) => {
    const res = await fetch(base);
    assert.equal(res.status, 500);
    assert.doesNotMatch(await res.text(), /secret/);
  });
});
