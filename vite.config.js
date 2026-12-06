import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import templates, { devContactApi } from './src/build/vite-plugin-templates.mjs';
import { writeFilmEntries } from './src/build/film-entries.mjs';

const root = import.meta.dirname;
const pages = {
  home: 'index.html',
  work: 'our-work/index.html',
  clients: 'clients/index.html',
  about: 'about-us/index.html',
  contact: 'contact-us/index.html',
  notFound: '404.html',
};

export default defineConfig({
  publicDir: 'static', // original client assets stay untouched in public/ (source library)
  plugins: [templates(), devContactApi()],
  server: { port: 5173, host: true },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssMinify: true,
    rollupOptions: {
      input: {
        ...Object.fromEntries(Object.entries(pages).map(([k, v]) => [k, resolve(root, v)])),
        ...writeFilmEntries(root),
      },
    },
  },
});
