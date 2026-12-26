import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COOKIE, SESSION_SECONDS, checkLogin, createSession, createThrottle, hashPassword, parseUsers, readSession, sign, verify } from '../server/admin/auth.mjs';

const SECRET = 's'.repeat(40);
const EMAIL = 'editor@example.com';
const RIGHT = 'correct horse battery';
const users = parseUsers(` Editor@Example.com=${await hashPassword(RIGHT)} , `);
const cookie = (token) => `other=1; ${COOKIE}=${token}`;

test('only the right email and password sign in', async () => {
  const tries = [['EDITOR@example.com ', RIGHT], [EMAIL, 'wrong'], ['nobody@example.com', RIGHT], [EMAIL, ''], [undefined, undefined]];
  const results = await Promise.all(tries.map(([email, password]) => checkLogin(users, email, password)));
  assert.deepEqual(results, [EMAIL, null, null, null, null]);
});

test('a session works until it expires, and not after it is altered', () => {
  const now = Date.now();
  const token = createSession(SECRET, users, EMAIL, now);
  assert.equal(readSession(SECRET, users, cookie(token), now).email, EMAIL);
  assert.equal(readSession(SECRET, users, cookie(token), now + SESSION_SECONDS * 1000 + 1), null);
  assert.equal(readSession('x'.repeat(40), users, cookie(token), now), null);
  const forged = `${Buffer.from(JSON.stringify({ email: EMAIL, exp: now * 2 })).toString('base64url')}.${token.split('.')[1]}`;
  assert.equal(readSession(SECRET, users, cookie(forged), now), null);
  ['', undefined, `${COOKIE}=`, `${COOKIE}=a.b`].forEach((c) => assert.equal(readSession(SECRET, users, c, now), null));
});

test('changing the password or removing the person ends their sessions', async () => {
  const token = createSession(SECRET, users, EMAIL);
  const changed = parseUsers(`${EMAIL}=${await hashPassword('another password')}`);
  assert.equal(readSession(SECRET, changed, cookie(token)), null);
  assert.equal(readSession(SECRET, new Map(), cookie(token)), null);
});

test('a token signed for one purpose is not accepted for another', () => {
  const token = sign(SECRET, 'upload', { email: EMAIL });
  assert.deepEqual(verify(SECRET, 'upload', token), { email: EMAIL });
  assert.equal(verify(SECRET, 'session', token), null);
});

test('guessing is blocked after the limit and allowed again after the wait', () => {
  const throttle = createThrottle({ limit: 3, windowMs: 1000 });
  [0, 1, 2].forEach((t) => {
    assert.equal(throttle.blocked('a', t), false);
    throttle.fail('a', t);
  });
  assert.equal(throttle.blocked('a', 3), true);
  assert.equal(throttle.blocked('b', 3), false);
  assert.equal(throttle.blocked('a', 1100), false);
});
