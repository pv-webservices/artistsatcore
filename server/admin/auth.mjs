/** Login, signed sessions and login throttling for the admin panel. Node's own crypto, no dependencies. */
import { scrypt, randomBytes, timingSafeEqual, createHmac, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const COOKIE = 'aac_admin';
export const SESSION_SECONDS = 12 * 60 * 60;
export const MIN_PASSWORD = 12;

/** "salt.hash", both base64url. No characters that .env files or dashboards treat specially. */
export async function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}.${(await scryptAsync(password, salt, KEY_LENGTH, SCRYPT)).toString('base64url')}`;
}

async function passwordMatches(password, stored) {
  const [salt, hash] = stored.split('.').map((p) => Buffer.from(p, 'base64url'));
  if (!hash || hash.length !== KEY_LENGTH) return false;
  return timingSafeEqual(await scryptAsync(password, salt, KEY_LENGTH, SCRYPT), hash);
}

/** ADMIN_USERS is "email=salt.hash", comma separated for more than one person. */
export const parseUsers = (value = '') =>
  new Map(value.split(',').map((u) => u.trim()).filter((u) => u.includes('=')).map((u) => {
    const at = u.indexOf('=');
    return [u.slice(0, at).trim().toLowerCase(), u.slice(at + 1).trim()];
  }));

// Checked when the email is unknown, so a wrong email takes as long as a wrong password.
const DUMMY = `${Buffer.alloc(16).toString('base64url')}.${Buffer.alloc(KEY_LENGTH).toString('base64url')}`;

/** @returns {Promise<string|null>} the user's email, or null */
export async function checkLogin(users, email, password) {
  const id = String(email || '').trim().toLowerCase();
  const stored = users.get(id);
  const ok = await passwordMatches(String(password || '').slice(0, 200), stored || DUMMY);
  return ok && stored ? id : null;
}

const mac = (secret, text) => createHmac('sha256', secret).update(text).digest('base64url');
const sameText = (a, b) => {
  const [x, y] = [a, b].map((t) => createHash('sha256').update(String(t)).digest());
  return timingSafeEqual(x, y);
};

/** Signs data for a purpose, so a token made for one use is not accepted for another. */
export function sign(secret, purpose, data) {
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  return `${body}.${mac(secret, `${purpose}:${body}`)}`;
}
export function verify(secret, purpose, token) {
  const [body, signature] = String(token || '').split('.');
  if (!body || !signature || !sameText(signature, mac(secret, `${purpose}:${body}`))) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

// Ties a session to the current password, so changing the password signs everyone using the old one out.
const passwordTag = (secret, stored) => mac(secret, `password:${stored}`).slice(0, 16);

export const createSession = (secret, users, email, now = Date.now()) =>
  sign(secret, 'session', { email, exp: now + SESSION_SECONDS * 1000, tag: passwordTag(secret, users.get(email)) });

export function readSession(secret, users, cookieHeader, now = Date.now()) {
  const cookie = String(cookieHeader || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
  const session = cookie && verify(secret, 'session', cookie.slice(COOKIE.length + 1));
  if (!session || !(session.exp > now)) return null;
  const stored = users.get(session.email);
  return stored && sameText(session.tag, passwordTag(secret, stored)) ? session : null;
}

export const sessionCookie = (value, { secure, maxAge = SESSION_SECONDS }) =>
  `${COOKIE}=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;

/**
 * Slows down password guessing. Counts live in memory, so each server instance keeps its own: a brake on top of the
 * slow password hash and the minimum password length, not a hard limit.
 */
export function createThrottle({ limit = 8, windowMs = 15 * 60 * 1000, maxKeys = 5000 } = {}) {
  const attempts = new Map();
  const recent = (key, now) => (attempts.get(key) || []).filter((t) => now - t < windowMs);
  return {
    blocked: (key, now = Date.now()) => recent(key, now).length >= limit,
    fail(key, now = Date.now()) {
      if (attempts.size >= maxKeys) attempts.delete(attempts.keys().next().value);
      attempts.set(key, [...recent(key, now), now]);
    },
    clear: (key) => attempts.delete(key),
  };
}
