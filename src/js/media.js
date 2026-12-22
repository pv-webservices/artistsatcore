/** Film lightbox player and inline film-page player (YouTube, loaded only on demand), photo lightbox. */
import { qs, qsa, lockScroll, unlockScroll } from './core.js';

const YT_ID = /^[\w-]{6,20}$/;

/**
 * Phones can refuse to start a video with sound by themselves, which can leave the player black. On touch screens the
 * film therefore loads paused, with YouTube's thumbnail and play button showing; elsewhere it starts straight away.
 */
const canAutoplay = () => !window.matchMedia('(hover: none), (pointer: coarse)').matches;

const watchUrl = (id, start) => `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ''}`;

/**
 * @param {string} id YouTube id
 * @param {number} start seconds
 * @param {string} title accessible name
 * @returns {HTMLIFrameElement}
 */
function ytFrame(id, start, title) {
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=${canAutoplay() ? 1 : 0}&rel=0&modestbranding=1&playsinline=1${start ? `&start=${start}` : ''}`;
  iframe.title = title || 'Film player';
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  // YouTube refuses to play (error 153) when it can't see which site embeds it.
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  return iframe;
}

/** Any [data-video] element opens that film in the lightbox player (never a new tab). */
export function initVideoModal() {
  const dialog = qs('[data-vmodal]');
  const frame = qs('[data-vmodal-frame]');
  const cap = qs('[data-vmodal-cap]');
  const link = qs('[data-vmodal-link]');
  if (!dialog || !frame) return;

  const close = () => { if (dialog.open) dialog.close(); };
  dialog.addEventListener('close', () => {
    frame.replaceChildren();
    if (cap) cap.textContent = '';
    unlockScroll();
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  qs('[data-vmodal-close]', dialog).addEventListener('click', close);

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-video]');
    if (!trigger || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = trigger.dataset.video;
    if (!YT_ID.test(id)) return;
    e.preventDefault();
    const start = Number.parseInt(trigger.dataset.start || '0', 10);
    const caption = trigger.dataset.caption || '';
    if (cap) cap.textContent = caption;
    if (link) link.href = watchUrl(id, start);
    lockScroll();
    // Open first: a player that loads inside a hidden dialog has no size to draw into.
    dialog.showModal();
    frame.replaceChildren(ytFrame(id, start, caption || trigger.getAttribute('aria-label')));
  });
}

/** Film pages: the still is a poster; pressing play swaps in the film, in place. */
export function initInlinePlayer() {
  qsa('[data-player]').forEach((box) => {
    const btn = qs('[data-player-play]', box);
    if (!btn || !YT_ID.test(box.dataset.id)) return;
    btn.addEventListener('click', () => {
      box.classList.add('is-playing');
      box.replaceChildren(ytFrame(box.dataset.id, Number.parseInt(box.dataset.start || '0', 10), box.dataset.title));
    });
  });
}

export function initLightbox() {
  const items = qsa('[data-lb-index]');
  const dialog = qs('[data-lightbox]');
  if (!items.length || !dialog) return;
  const imgEl = qs('[data-lb-img]', dialog);
  const cap = qs('[data-lb-cap]', dialog);
  const count = qs('[data-lb-count]', dialog);
  const list = items.map((a) => ({ src: a.getAttribute('href'), alt: qs('img', a)?.alt || '' }));
  let index = 0;

  const show = (i) => {
    index = (i + list.length) % list.length;
    imgEl.src = list[index].src;
    imgEl.alt = list[index].alt;
    cap.textContent = '';
    count.textContent = `${String(index + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
    [index + 1, index - 1].forEach((n) => { const pre = new Image(); pre.src = list[(n + list.length) % list.length].src; });
  };
  items.forEach((a, i) => a.addEventListener('click', (e) => {
    e.preventDefault();
    show(i);
    lockScroll();
    dialog.showModal();
  }));
  dialog.addEventListener('close', unlockScroll);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  qs('[data-lb-close]', dialog).addEventListener('click', () => dialog.close());
  qs('[data-lb-prev]', dialog).addEventListener('click', () => show(index - 1));
  qs('[data-lb-next]', dialog).addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });
  let x0 = null;
  dialog.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  dialog.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 45) show(index + (dx < 0 ? 1 : -1));
    x0 = null;
  });
}
