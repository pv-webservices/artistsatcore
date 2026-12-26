import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import templates, { devContactApi } from './src/build/vite-plugin-templates.mjs';
import { writeFilmEntries } from './src/build/film-entries.mjs';
import adminDevApi from './src/build/vite-plugin-admin-api.mjs';
import { loadContent } from './src/build/load-content.mjs';

const root = import.meta.dirname;
const pages = {
  home: 'index.html',
  work: 'our-work/index.html',
  clients: 'clients/index.html',
  about: 'about-us/index.html',
  contact: 'contact-us/index.html',
  notFound: '404.html',
  admin: 'admin/index.html',
};

export default defineConfig({
  publicDir: 'static', // original client assets stay untouched in public/ (source library)
  plugins: [templates(), devContactApi(), adminDevApi()],
  server: { port: 5173, host: true },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    modulePreload: { polyfill: false }, // every current browser has it; without this the public pages load an extra script
    cssMinify: true,
    rollupOptions: {
      input: {
        ...Object.fromEntries(Object.entries(pages).map(([k, v]) => [k, resolve(root, v)])),
        ...writeFilmEntries(root, loadContent(root).content.films),
      },
    },
  },
});
