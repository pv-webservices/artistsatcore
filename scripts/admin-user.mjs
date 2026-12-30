#!/usr/bin/env node
/** Makes the settings for an admin login. Usage: npm run admin:user. The password is typed, never stored or passed as an argument. */
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { hashPassword, MIN_PASSWORD } from '../server/admin/auth.mjs';
import { isEmail } from '../src/shared/content-utils.mjs';

let muted = false;
const output = new Writable({ write(chunk, _, done) { if (!muted) process.stdout.write(chunk); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: true });
const askHidden = async (question) => {
  process.stdout.write(question);
  muted = true;
  const answer = await rl.question('');
  muted = false;
  process.stdout.write('\n');
  return answer;
};

const email = (await rl.question('Email: ')).trim().toLowerCase();
const password = await askHidden(`Password (at least ${MIN_PASSWORD} characters, hidden as you type): `);
const again = await askHidden('Same password again: ');
rl.close();

const problem = (!isEmail(email) && 'That is not an email address.')
  || (password.length < MIN_PASSWORD && `The password needs at least ${MIN_PASSWORD} characters.`)
  || (password !== again && 'The two passwords do not match.');
if (problem) {
  console.error(`\n${problem} Nothing was made.`);
  process.exitCode = 1;
} else {
  console.log(`
Add these to the hosting settings (cPanel > Setup Node.js App, or Vercel > Settings > Environment Variables):

ADMIN_USERS=${email}=${await hashPassword(password)}
SESSION_SECRET=${randomBytes(32).toString('base64url')}

A second person: run this again and join both ADMIN_USERS values with a comma. Keep the first SESSION_SECRET.`);
}
