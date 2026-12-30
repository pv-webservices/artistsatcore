/**
 * Build-time templating: replaces <!--@name {json}--> markers in the HTML entry files with the output of the
 * matching function in compose.mjs. The result is plain static HTML (SEO-friendly).
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadContent } from './load-content.mjs';

const MARKER = /<!--@(\w+)(\s+\{[\s\S]*?\})?\s*-->/g;
const SITE_URL = 'https://artistsatcore.com';
const STATIC_PAGES = ['/', '/our-work/', '/clients/', '/about-us/', '/contact-us/'];

function sitemap(films) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [...STATIC_PAGES, ...films.map((f) => `/our-work/${f.slug}/`)];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`;
}

export default function templates() {
  let server = null;
  /** In dev the modules go through Vite, so template edits show without a restart. */
  const load = (file) => (server ? server.ssrLoadModule(`/${file}`) : import(pathToFileURL(path.resolve(file)).href));

  return {
    name: 'aac-templates',
    configureServer(s) {
      server = s;
    },
    handleHotUpdate({ file, server: s }) {
      if (file.replace(/\\/g, '/').includes('/src/build/')) s.ws.send({ type: 'full-reload' });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(loadContent().content.films) });
      // The admin panel polls this to know when a published change has gone live.
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ commit: process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || 'local' }) });
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        if (!html.includes('<!--@')) return html;
        const { applyContent } = await load('src/build/site-data.mjs');
        const registry = await load('src/build/compose.mjs');
        const { content, media } = loadContent();
        applyContent(content, media);
        return html.replace(MARKER, (match, name, json) => {
          if (typeof registry[name] !== 'function') throw new Error(`Unknown template marker: ${name}`);
          return registry[name](json ? JSON.parse(json.trim()) : undefined);
        });
      },
    },
  };
}

/** Dev-only stand-in for the form service, so the form can be tested locally without sending email. */
export function devContactApi() {
  return {
    name: 'aac-dev-contact',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/dev-enquiry', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          return res.end();
        }
        req.resume();
        req.on('end', () => {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: 'true', dev: true }));
        });
      });
    },
  };
}
