/**
 * Uploads release/site to public_html over encrypted FTP. GitHub runs it after every publish (.github/workflows/deploy.yml).
 * Only changed files are sent. The list of files it put there is kept on the server, and only files on that list are ever
 * deleted, so cPanel's own files (php.ini, cgi-bin, .well-known, the Node.js app folder) are left alone.
 */
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { request } from 'node:https';
import path from 'node:path';
import { Readable, Writable } from 'node:stream';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { Client, FTPError } from 'basic-ftp';

const SITE_DIR = 'release/site';
export const MANIFEST = '.ht-deploy.json';
const PENDING = 'pending'; // stands in for the hash of a file that is about to change
const TEMP_SUFFIX = '.uploading';
const NOT_FOUND = 550;
const ATTEMPTS = 3;
const RETRY_MS = 5000;
const TIMEOUT_MS = 30_000;

/** Pages go up after the files they use, and version.json last: the admin panel reads it to see that a publish is live. */
const stage = (name) => {
  if (name === 'version.json') return 2;
  return name.endsWith('.html') || name.endsWith('.htaccess') ? 1 : 0;
};
const isSafePath = (name) => name !== MANIFEST && !/[\\\r\n]/.test(name) && name.split('/').every((part) => part && part !== '.' && part !== '..');

/** Compares two { file name: hash } lists. The remote one comes from the server, so its names are checked before deleting. */
export function planDeploy(local, remote) {
  const upload = Object.keys(local).filter((name) => local[name] !== remote[name])
    .sort((a, b) => stage(a) - stage(b) || (a < b ? -1 : 1));
  const remove = Object.keys(remote).filter((name) => !Object.hasOwn(local, name) && isSafePath(name)).sort();
  return { upload, remove };
}

export async function hashFiles(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const pairs = await Promise.all(entries.filter((e) => e.isFile()).map(async (entry) => {
    const full = path.join(entry.parentPath, entry.name);
    return [path.relative(dir, full).replaceAll('\\', '/'), createHash('sha256').update(await readFile(full)).digest('hex')];
  }));
  return Object.fromEntries(pairs);
}

/** Runs an FTP command and gives null when the server says the file is not there. */
const orNull = (promise) => promise.catch((err) => {
  if (err instanceof FTPError && err.code === NOT_FOUND) return null;
  throw err;
});

async function readManifest(client, root) {
  const chunks = [];
  const sink = new Writable({ write(chunk, _, done) { chunks.push(chunk); done(); } });
  if (!await orNull(client.downloadTo(sink, `${root}/${MANIFEST}`))) return {};
  try {
    const { files } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return files && typeof files === 'object' ? files : {};
  } catch {
    console.warn('The file list on the server is damaged. Sending every file again.');
    return {};
  }
}

/** Uploads next to the old file and then swaps, so a visitor never gets half a file. */
async function put(client, source, target) {
  await client.uploadFrom(source, `${target}${TEMP_SUFFIX}`);
  await client.rename(`${target}${TEMP_SUFFIX}`, target);
}
const putManifest = (client, root, files) => put(client, Readable.from([Buffer.from(JSON.stringify({ files }))]), `${root}/${MANIFEST}`);

async function makeFolders(client, root, names) {
  const folders = [...new Set(names.map((name) => path.posix.dirname(name)))].filter((folder) => folder !== '.').sort();
  for (const folder of folders) await client.ensureDir(`${root}/${folder}`);
  await client.cd(root);
}

export async function sync(client, dir) {
  const root = (await client.pwd()).replace(/\/$/, '');
  if (await orNull(client.size(`${root}/index.html`)) === null) {
    throw new Error('There is no index.html where this FTP account starts. Set the account\'s directory to public_html in cPanel > FTP Accounts.');
  }
  const [local, remote] = [await hashFiles(dir), await readManifest(client, root)];
  if (!local['index.html'] || !local['version.json']) throw new Error(`${dir} does not hold a built site.`);
  const { upload, remove } = planDeploy(local, remote);
  if (!upload.length && !remove.length) return { uploaded: 0, removed: 0 };

  // If this run stops half way, the next one sees which files it cannot trust and sends or removes them again.
  await putManifest(client, root, { ...remote, ...Object.fromEntries(upload.map((name) => [name, PENDING])) });
  await makeFolders(client, root, upload);
  for (const name of upload) await put(client, path.join(dir, name), `${root}/${name}`);
  for (const name of remove) await orNull(client.remove(`${root}/${name}`));
  await putManifest(client, root, local);
  return { uploaded: upload.length, removed: remove.length };
}

/** A dropped connection is tried again. A refusal, such as a wrong password, is not: repeating it can lock the account. */
export async function deploy({ host, port = 21, user, password, dir = SITE_DIR, retryMs = RETRY_MS }) {
  for (let attempt = 1; ; attempt += 1) {
    const client = new Client(TIMEOUT_MS);
    try {
      await client.access({ host, port, user, password, secure: true });
      return await sync(client, dir);
    } catch (err) {
      const isDropped = !(err instanceof FTPError) && Boolean(err.code || client.closed);
      if (!isDropped || attempt === ATTEMPTS) throw err;
      console.warn(`Connection problem (${err.message}). Trying again.`);
      await sleep(retryMs);
    } finally {
      client.close();
    }
  }
}

/** The commit the site shows. Asks the hosting server itself, so DNS that has not caught up does not matter. */
export function liveCommit(server, siteHost) {
  return new Promise((done, fail) => {
    const options = { host: server, servername: siteHost, path: '/version.json', headers: { Host: siteHost }, timeout: TIMEOUT_MS };
    const req = request(options, async (res) => {
      try {
        const body = Buffer.concat(await res.toArray()).toString('utf8');
        if (res.statusCode !== 200) throw new Error(`The site answered ${res.statusCode}.`);
        done(JSON.parse(body).commit);
      } catch (err) { fail(err); }
    });
    req.on('timeout', () => req.destroy(new Error('The site did not answer in time.')));
    req.on('error', fail);
    req.end();
  });
}

async function main() {
  const { FTP_SERVER, FTP_USERNAME, FTP_PASSWORD, SITE_HOST, GITHUB_SHA } = process.env;
  const missing = Object.entries({ FTP_SERVER, FTP_USERNAME, FTP_PASSWORD, SITE_HOST, GITHUB_SHA }).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) throw new Error(`Missing settings: ${missing.join(', ')}. The FTP login goes in GitHub > Settings > Secrets and variables > Actions.`);
  const { uploaded, removed } = await deploy({ host: FTP_SERVER, user: FTP_USERNAME, password: FTP_PASSWORD });
  console.log(`Uploaded ${uploaded} files, removed ${removed}.`);
  const commit = await liveCommit(FTP_SERVER, SITE_HOST);
  if (commit !== GITHUB_SHA) throw new Error(`The upload finished, but ${SITE_HOST} still shows ${commit}. Check that the FTP account's directory is public_html.`);
  console.log(`${SITE_HOST} now shows ${commit}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main().catch((err) => {
    console.error(`Deploy failed: ${err.message}`);
    process.exitCode = 1;
  });
}
