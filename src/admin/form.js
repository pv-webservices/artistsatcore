/** Builds a page's form: its sections, their fields, and lists whose items can be added, moved and deleted. */
import { h, icon, iconButton, toast } from './dom.js';
import * as store from './store.js';
import { control } from './fields.js';
import { thumb } from './images.js';
import { blankItem, joinPath } from '../shared/schema.mjs';
import { dropFilm, getIn, setIn } from '../shared/content-utils.mjs';

/** Paths of the sections and list items that are unfolded. Kept while the form is rebuilt. */
const open = new Set();
let onOpenFilm = () => {};
let search = '';
export const setFilmListener = (fn) => { onOpenFilm = fn; };

const parentsOf = (path) => path.split('.').map((_, i, all) => all.slice(0, i + 1).join('.'));
export const unfold = (path) => { parentsOf(path).forEach((p) => open.add(p)); search = ''; };

function setItems(path, items, { content = store.get().content, keepOpen = null } = {}) {
  // Positions have shifted, so unfolded items are folded, except the one being worked on.
  [...open].filter((p) => p.startsWith(`${path}.`)).forEach((p) => open.delete(p));
  if (keepOpen !== null) open.add(`${path}.${keepOpen}`);
  store.commit(setIn(content, path, items));
}

function removeItem(x, path, items, i) {
  const { content } = store.get();
  const item = items[i];
  if (items.length <= (x.min || 0)) { toast(`Keep at least one ${x.one}.`); return; }
  if (path === 'work.groups') {
    const count = content.films.filter((f) => f.group === item.key).length;
    if (count) { toast(`${item.title} still has ${count} film${count === 1 ? '' : 's'}. Move them to another section first, on the Films page.`); return; }
  }
  const next = path === 'films' ? dropFilm(content, item.slug) : content;
  setItems(path, items.filter((_, n) => n !== i), { content: next });
  const name = x.of ? '' : x.title?.(item, content);
  toast(`${name ? `“${name}”` : `The ${x.one}`} deleted.`, { label: 'Undo', run: store.undo });
}

function move(path, items, from, to) {
  if (from === to || to < 0 || to >= items.length) return;
  const rest = items.filter((_, n) => n !== from);
  setItems(path, [...rest.slice(0, to), items[from], ...rest.slice(to)]);
}

const dragType = (path) => `text/x-${path.toLowerCase()}`;

/** Drag an item by its handle to a new place in the same list. The arrow buttons do the same from the keyboard. */
function makeDraggable(row, handle, path, i) {
  handle.addEventListener('pointerdown', () => { row.draggable = true; });
  handle.addEventListener('pointerup', () => { row.draggable = false; });
  row.addEventListener('dragstart', (e) => { e.stopPropagation(); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData(dragType(path), String(i)); row.classList.add('is-dragging'); });
  row.addEventListener('dragend', () => { row.draggable = false; row.classList.remove('is-dragging'); });
}

/** How far a point is from a row, 0 inside it. */
function distanceTo(row, x, y) {
  const b = row.getBoundingClientRect();
  return Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
}

/** The whole list takes the drop, at the row nearest the pointer, so letting go in the gap between two rows still counts. */
function acceptDrops(list, rows, path) {
  const nearest = (e) => rows.filter((r) => !r.hidden).reduce((a, b) => (distanceTo(b, e.clientX, e.clientY) < distanceTo(a, e.clientX, e.clientY) ? b : a));
  const mark = (target) => rows.forEach((r) => r.classList.toggle('is-over', r === target));
  const accepts = (e) => rows.length > 0 && e.dataTransfer.types.includes(dragType(path));
  list.addEventListener('dragover', (e) => {
    if (!accepts(e)) return;
    e.preventDefault();
    e.stopPropagation();
    mark(nearest(e));
  });
  list.addEventListener('dragleave', (e) => { if (!list.contains(e.relatedTarget)) mark(null); });
  list.addEventListener('dragend', () => mark(null));
  list.addEventListener('drop', (e) => {
    if (!accepts(e)) return;
    e.preventDefault();
    e.stopPropagation();
    mark(null);
    move(path, getIn(store.get().content, path), Number(e.dataTransfer.getData(dragType(path))), rows.indexOf(nearest(e)));
  });
}

function itemActions(x, path, items, i, name) {
  return [
    iconButton('up', `Move ${name} up`, () => move(path, items, i, i - 1), { disabled: i === 0 }),
    iconButton('down', `Move ${name} down`, () => move(path, items, i, i + 1), { disabled: i === items.length - 1 }),
    iconButton('trash', `Delete ${name}`, () => removeItem(x, path, items, i)),
  ];
}

function itemRow(x, path, items, i) {
  const item = items[i];
  const itemPath = `${path}.${i}`;
  const handle = h('span', { class: 'grip', title: 'Drag to move' }, icon('grip'));
  if (x.of) {
    const row = h('li', { class: 'item item--line' }, handle, control({ ...x.of, label: '', key: x.of.key }, itemPath, item), ...itemActions(x, path, items, i, `${x.one} ${i + 1}`));
    makeDraggable(row, handle, path, i);
    return row;
  }
  const { content } = store.get();
  const isOpen = open.has(itemPath);
  const title = x.title?.(item, content) || `New ${x.one}`;
  const body = h('div', { class: 'item__body', hidden: !isOpen });
  const fill = () => {
    const now = getIn(store.get().content, itemPath);
    body.replaceChildren(...x.fields.map((f) => field(f, joinPath(itemPath, f.key), now[f.key])).filter(Boolean));
  };
  if (isOpen) fill();
  const toggle = h('button', { type: 'button', class: 'item__toggle', 'aria-expanded': String(isOpen), onclick: () => {
    const show = body.hidden;
    if (show) { open.add(itemPath); fill(); } else open.delete(itemPath);
    body.hidden = !show;
    toggle.setAttribute('aria-expanded', String(show));
    row.classList.toggle('is-open', show);
    if (path === 'films') onOpenFilm(show ? itemPath : null);
  } }, x.thumb ? thumb(item[x.thumb]) : null, h('span', { class: 'item__title', 'data-title-of': itemPath }, title), x.note ? h('span', { class: 'item__note' }, x.note(item)) : null);
  const row = h('li', { class: `item${isOpen ? ' is-open' : ''}`, 'data-path': itemPath }, h('div', { class: 'item__bar' }, handle, toggle, ...itemActions(x, path, items, i, title)), body);
  makeDraggable(row, handle, path, i);
  return row;
}

function listField(x, path, items) {
  const rows = items.map((_, i) => itemRow(x, path, items, i));
  const filter = (query) => {
    search = query;
    const q = query.trim().toLowerCase();
    rows.forEach((row, i) => { row.hidden = Boolean(q) && !`${items[i].title} ${items[i].client}`.toLowerCase().includes(q); });
  };
  const add = () => {
    const item = blankItem(x, store.get().content);
    // New films go first, where a new film usually belongs. Everything else goes to the end.
    const at = path === 'films' ? 0 : items.length;
    setItems(path, [...items.slice(0, at), item, ...items.slice(at)], { keepOpen: at });
    if (path === 'films') onOpenFilm(`films.${at}`);
    document.querySelector(`[data-path="${path}.${at}"] .input`)?.focus();
  };
  const addButton = items.length < x.max ? h('button', { type: 'button', class: 'btn btn--add', onclick: add }, icon('plus'), `Add ${/^[aeiou]/.test(x.one) ? 'an' : 'a'} ${x.one}`) : null;
  const searchBox = x.search ? h('input', { type: 'search', class: 'input', placeholder: 'Search by title or client', 'aria-label': 'Search films', value: search, oninput: (e) => filter(e.target.value) }) : null;
  if (x.search && search) filter(search);
  const isPageList = Boolean(x.search);
  const list = h('ul', { class: 'items' }, ...rows);
  acceptDrops(list, rows, path);
  return h('div', { class: `list${x.grid ? ' list--compact' : ''}`, 'data-path': path },
    x.label && !isPageList ? h('h3', { class: 'field__label' }, x.label) : null,
    x.hint ? h('p', { class: 'hint' }, x.hint) : null,
    isPageList ? h('div', { class: 'row row--spread' }, searchBox, addButton) : null,
    list, items.length ? null : h('p', { class: 'empty' }, 'Nothing here yet.'), h('p', { class: 'field__error', role: 'alert' }), isPageList ? null : addButton);
}

const field = (x, path, value) => (x.type === 'list' ? listField(x, path, value) : control(x, path, value));

function sectionPanel(section, isOnly) {
  const { content } = store.get();
  const id = `section:${section.path}:${section.label}`;
  const source = section.path ? getIn(content, section.path) : content;
  const fields = () => section.fields.map((x) => field(x, joinPath(section.path, x.key), source[x.key])).filter(Boolean);
  if (section.bare) return h('div', { class: 'panel panel--bare' }, ...fields());

  const hiddenPath = joinPath(section.path, 'hidden');
  const isHidden = section.hideable && source.hidden;
  const details = h('details', { class: `panel${isHidden ? ' is-off' : ''}`, open: open.has(id) || isOnly, 'data-section': id, ontoggle: () => (details.open ? open.add(id) : open.delete(id)) },
    h('summary', {}, h('span', { class: 'panel__title' }, section.label), isHidden ? h('span', { class: 'tag' }, 'Removed from site') : null, icon('down')),
    h('div', { class: 'panel__body' },
      section.shared ? h('p', { class: 'note' }, section.shared) : null, section.note ? h('p', { class: 'note' }, section.note) : null,
      ...fields(),
      section.hideable ? h('div', { class: 'panel__foot' }, h('button', { type: 'button', class: `btn${isHidden ? ' btn--solid' : ' btn--danger'}`, onclick: () => {
        store.setField(hiddenPath, !isHidden);
        if (!isHidden) toast(`“${section.label}” removed. Its content is kept, so you can put it back.`, { label: 'Undo', run: store.undo });
      } }, isHidden ? 'Put this section back' : 'Remove this section')) : null));
  return details;
}

export function pageForm(page) {
  if (!page.sections.some((s) => open.has(`section:${s.path}:${s.label}`))) open.add(`section:${page.sections[0].path}:${page.sections[0].label}`);
  return h('div', { class: 'page' }, ...page.sections.map((s) => sectionPanel(s, page.sections.length === 1)));
}

/** Unfolds everything around a path that is on screen, scrolls to it and puts the cursor in it. */
export function revealField(root, path) {
  const at = parentsOf(path).reverse().map((p) => root.querySelector(`[data-path="${CSS.escape(p)}"]`)).find(Boolean)
    || [...root.querySelectorAll('[data-path]')].find((el) => el.dataset.path.startsWith(`${path}.`))?.closest('.panel');
  if (!at) return;
  const panel = at.closest('details');
  if (panel) panel.open = true;
  at.scrollIntoView({ block: 'center', behavior: 'smooth' });
  at.classList.add('is-found');
  setTimeout(() => at.classList.remove('is-found'), 1600);
  at.querySelector('.input, .image__thumb, .item__toggle')?.focus({ preventScroll: true });
}

export function showErrors(root, errors) {
  root.querySelectorAll('.has-error').forEach((el) => { el.classList.remove('has-error'); el.querySelector('.field__error').textContent = ''; });
  errors.forEach(({ path, message }) => {
    const el = root.querySelector(`[data-path="${CSS.escape(path)}"]`);
    const slot = el?.querySelector('.field__error');
    if (!slot) return;
    el.classList.add('has-error');
    slot.textContent = message;
  });
}

/** Keeps an item's row title in step with its title field while typing, without rebuilding the form. */
export function refreshTitles(root, page) {
  const { content } = store.get();
  page.sections.forEach((s) => s.fields.filter((x) => x.type === 'list' && x.title).forEach((x) => {
    const path = joinPath(s.path, x.key);
    getIn(content, path).forEach((item, i) => {
      const el = root.querySelector(`[data-title-of="${CSS.escape(`${path}.${i}`)}"]`);
      if (el) el.textContent = x.title(item, content) || `New ${x.one}`;
    });
  }));
}
