/** Tiny element builder, icons, and the toast and dialog helpers. Text always goes in as text, never as HTML. */

/** h('button', { class: 'x', onclick: fn }, 'Label', child, null) */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  Object.entries(props || {}).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'selected') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  });
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false && c !== ''));
  return el;
}

const PATHS = {
  up: 'm6 15 6-6 6 6', down: 'm6 9 6 6 6-6', trash: 'M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v5m4-5v5', plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6 6 18',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'm15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  desktop: 'M3 5h18v11H3zM9 20h6m-3-4v4', phone: 'M8 3h8v18H8zM11 18h2', external: 'M7 17 17 7M9 7h8v8', check: 'm5 12 5 5 9-10',
};
export function icon(name) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `icon icon--${name}`);
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}

export const iconButton = (name, label, onclick, props = {}) =>
  h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, title: label, onclick, ...props }, icon(name));

let toastTimer = null;
/** @param {{label: string, run: () => void}} [action] */
export function toast(message, action) {
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const el = h('div', { class: 'toast', role: 'status' }, h('span', {}, message),
    action && h('button', { type: 'button', onclick: () => { el.remove(); action.run(); } }, action.label));
  // A modal dialog covers the page, so the toast goes inside the open one.
  (document.querySelector('dialog[open]') || document.body).append(el);
  toastTimer = setTimeout(() => el.remove(), action ? 8000 : 5000);
}

/** Opens a modal. Resolves nothing; the content calls close(). */
export function openDialog(title, build, { wide = false, onclose } = {}) {
  const dialog = h('dialog', { class: `dialog${wide ? ' dialog--wide' : ''}`, 'aria-label': title });
  const close = () => dialog.close();
  dialog.append(h('header', { class: 'dialog__head' }, h('h2', {}, title), iconButton('close', 'Close', close)), h('div', { class: 'dialog__body' }, build(close)));
  dialog.addEventListener('close', () => {
    // A message shown as the dialog closes has to outlive it.
    const message = dialog.querySelector('.toast');
    if (message) document.body.append(message);
    dialog.remove();
    onclose?.();
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  document.body.append(dialog);
  dialog.showModal();
  return close;
}
