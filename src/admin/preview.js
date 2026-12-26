/** Live preview: runs the site's own templates in the browser and shows the result in a frame. Clicking opens the field. */
import siteCss from '../styles/main.css?url';
import { applyContent } from '../build/site-data.mjs';
import { pageBody, filmBody } from '../build/compose.mjs';
import { h } from './dom.js';

const WIDTHS = { desktop: 1360, phone: 390 };
const FONTS = 'https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Work+Sans:wght@400;500;600&display=swap';
// The admin's security policy also covers this frame, so nothing inside it can run scripts.
const SHELL = `<!doctype html><html lang="en" class="no-anim is-ready"><head><meta charset="utf-8"><link rel="stylesheet" href="${FONTS}"><link rel="stylesheet" href="${siteCss}">
<style>[data-edit]{cursor:pointer}[data-edit]:hover{outline:2px solid #1f6feb;outline-offset:2px}.is-picked{outline:3px solid #1f6feb!important;outline-offset:2px}.wa-fab{display:none}</style></head><body id="top"></body></html>`;

export function createPreview({ onPick }) {
  const frame = h('iframe', { title: 'Preview of the page', srcdoc: SHELL });
  const message = h('p', { class: 'preview__message', hidden: true }, 'The preview will come back when the fields are filled in.');
  const stage = h('div', { class: 'preview__stage' }, frame, message);
  let device = 'desktop';
  let isLoaded = false;
  let pending = null;
  let shown = '';

  function fit() {
    const width = WIDTHS[device];
    const scale = Math.min(1, stage.clientWidth / width);
    Object.assign(frame.style, { width: `${width}px`, height: `${stage.clientHeight / scale}px`, transform: `scale(${scale})`, left: `${Math.max(0, (stage.clientWidth - width * scale) / 2)}px` });
  }
  new ResizeObserver(fit).observe(stage);

  function draw({ page, slug, content, media }) {
    const doc = frame.contentDocument;
    const key = `${page}:${slug || ''}`;
    const y = shown === key ? frame.contentWindow.scrollY : 0;
    try {
      applyContent(content, media, { preview: true });
      doc.body.dataset.page = page;
      doc.body.innerHTML = page === 'film' ? filmBody({ slug }) : pageBody({ page });
      message.hidden = true;
    } catch (err) {
      console.warn('Preview:', err.message);
      message.hidden = false;
      return;
    }
    shown = key;
    frame.contentWindow.scrollTo(0, y);
  }

  frame.addEventListener('load', () => {
    isLoaded = true;
    const doc = frame.contentDocument;
    doc.addEventListener('click', (e) => {
      const hit = e.target.closest('[data-edit]');
      if (!e.target.closest('summary')) e.preventDefault();
      if (hit) onPick(hit.dataset.edit);
    });
    doc.addEventListener('submit', (e) => e.preventDefault());
    fit();
    if (pending) draw(pending);
  });

  return {
    el: stage,
    setDevice(next) { device = next; fit(); },
    update(view) { pending = view; if (isLoaded) draw(view); },
    /** Scrolls the preview to the part a field belongs to. */
    reveal(path) {
      const doc = frame.contentDocument;
      if (!doc?.body) return;
      doc.querySelectorAll('.is-picked').forEach((el) => el.classList.remove('is-picked'));
      const parts = path.split('.');
      const el = parts.map((_, i) => parts.slice(0, parts.length - i).join('.')).map((p) => doc.querySelector(`[data-edit="${CSS.escape(p)}"]`)).find(Boolean);
      if (!el || el.closest('.drawer')) return;
      el.classList.add('is-picked');
      const box = el.getBoundingClientRect();
      if (box.top < 90 || box.bottom > frame.contentWindow.innerHeight) frame.contentWindow.scrollTo({ top: box.top + frame.contentWindow.scrollY - 140, behavior: 'smooth' });
    },
  };
}
