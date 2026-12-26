/**
 * Writes one entry file per film (our-work/<slug>/index.html), so every film has its own page.
 * The files are generated on every dev start, build and local publish, and are git-ignored.
 */
import { mkdirSync, writeFileSync, readdirSync, rmSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const entry = (slug) => `<!doctype html>
<html lang="en-IN">
<head>
<!--@filmHead {"slug":"${slug}"}-->
<script type="module" src="/src/js/main.js"></script>
</head>
<body data-page="film" id="top">
<!--@filmBody {"slug":"${slug}"}-->
</body>
</html>
`;

const writeIfChanged = (file, text) => {
  if (existsSync(file) && readFileSync(file, 'utf8') === text) return;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
};

/** @returns {Record<string, string>} rollup input map: film-<slug> -> absolute entry path */
export function writeFilmEntries(root, films) {
  const dir = path.join(root, 'our-work');
  const slugs = new Set(films.map((f) => f.slug));
  slugs.forEach((slug) => { if (!SLUG.test(slug)) throw new Error(`Invalid film address: ${slug}`); });
  // Remove pages for films that were taken out of the list.
  if (existsSync(dir)) {
    readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !slugs.has(d.name))
      .forEach((d) => rmSync(path.join(dir, d.name), { recursive: true, force: true }));
  }
  return Object.fromEntries(
    [...slugs].map((slug) => {
      const file = path.join(dir, slug, 'index.html');
      writeIfChanged(file, entry(slug));
      return [`film-${slug}`, file];
    }),
  );
}
