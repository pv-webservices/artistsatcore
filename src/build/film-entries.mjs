/**
 * Writes one entry file per film (our-work/<slug>/index.html) from FILMS, so every film has its own page.
 * The files are generated on every dev start and build, and are git-ignored.
 */
import { mkdirSync, writeFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import path from 'node:path';
import { FILMS } from './site-data.mjs';

const entry = (slug) => `<!doctype html>
<html lang="en-IN">
<head>
<!--@filmHead {"slug":"${slug}"}-->
<script type="module" src="/src/js/main.js"></script>
</head>
<body data-page="film" id="top">
<!--@header {"current":"/our-work/"}-->
<main id="main">
<!--@filmPage {"slug":"${slug}"}-->
</main>
<!--@footer-->
<!--@globals-->
</body>
</html>
`;

/** @returns {Record<string, string>} rollup input map: film-<slug> -> absolute entry path */
export function writeFilmEntries(root) {
  const dir = path.join(root, 'our-work');
  const slugs = new Set(FILMS.map((f) => f.slug));
  // Remove pages for films that were taken out of the list.
  if (existsSync(dir)) {
    readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !slugs.has(d.name))
      .forEach((d) => rmSync(path.join(dir, d.name), { recursive: true, force: true }));
  }
  return Object.fromEntries(
    [...slugs].map((slug) => {
      const file = path.join(dir, slug, 'index.html');
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, entry(slug));
      return [`film-${slug}`, file];
    }),
  );
}
