/**
 * Packs the built site for a cPanel host. Run it with: npm run package:cpanel
 * With --site-only it stops after release/site, the folder that scripts/deploy-cpanel.mjs uploads.
 * release/site-1.zip, site-2.zip...  unpack inside public_html (in parts, so each upload stays small)
 * release/admin-api.zip              unpack in its own folder outside public_html, then add it under Setup Node.js App
 */
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const OUT = 'release';
const API_PARTS = ['server/admin', 'src/build', 'src/shared'];
const MAX_PART = 8_000_000;
// The Windows tar can write zip files. Git Bash puts a GNU tar first in PATH, which cannot.
const TAR = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'bsdtar';

/** Every folder and file under dir, parents first, as { name, size } with size null for folders. */
async function list(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const found = await Promise.all(entries.map(async (entry) => {
    const full = path.join(entry.parentPath, entry.name);
    return { name: path.relative(dir, full).replaceAll('\\', '/'), size: entry.isDirectory() ? null : (await stat(full)).size };
  }));
  return found.sort((a, b) => (a.name < b.name ? -1 : 1));
}

/** Splits files into groups of at most MAX_PART bytes. Every group carries the folder list, so any order of unpacking works. */
function split(entries) {
  const folders = entries.filter((e) => e.size === null);
  const { groups } = entries.filter((e) => e.size !== null).reduce(({ groups, size }, file) => (
    size + file.size > MAX_PART
      ? { groups: [...groups, [file]], size: file.size }
      : { groups: [...groups.slice(0, -1), [...groups.at(-1), file]], size: size + file.size }
  ), { groups: [[]], size: 0 });
  return groups.map((files) => [...folders, ...files]);
}

/** Windows has no Unix permissions, so a plain zip would unpack world-writable. The list sets 755 and 644 instead. */
async function zip(dir, entries, name) {
  const lines = entries.map((e) => (e.size === null ? `./${e.name} type=dir mode=0755` : `./${e.name} type=file mode=0644 contents=${dir}/${e.name}`));
  const spec = path.join(OUT, `${name}.mtree`);
  await writeFile(spec, `#mtree\n${lines.join('\n')}\n`);
  execFileSync(TAR, ['-a', '-cf', `${name}.zip`, `@${name}.mtree`], { cwd: OUT });
  await rm(spec);
}

const [site, api] = [path.join(OUT, 'site'), path.join(OUT, 'admin-api')];

async function packSite() {
  await rm(OUT, { recursive: true, force: true });
  await cp('dist', site, { recursive: true });
  await cp('hosting/cpanel/public_html', site, { recursive: true });
}

async function packAdminApi() {
  await mkdir(api, { recursive: true });
  await Promise.all(API_PARTS.map((part) => cp(part, path.join(api, part), { recursive: true })));
  await cp('hosting/cpanel/app.cjs', path.join(api, 'app.cjs'));
  const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
  const manifest = { name: 'artistsatcore-admin-api', private: true, type: 'module', dependencies: { sharp: lock.packages['node_modules/sharp'].version } };
  await writeFile(path.join(api, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

async function zipAll() {
  const parts = split(await list(site));
  await Promise.all([
    ...parts.map((entries, i) => zip('site', entries, `site-${i + 1}`)),
    zip('admin-api', await list(api), 'admin-api'),
  ]);
  console.log(`Made ${parts.length} site parts and admin-api.zip in ${OUT}/`);
}

await packSite();
if (!process.argv.includes('--site-only')) {
  await packAdminApi();
  await zipAll();
}
