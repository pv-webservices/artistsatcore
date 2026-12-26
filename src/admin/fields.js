/** One control per field type. Each takes (field, path, value) and returns an element. */
import { h, iconButton } from './dom.js';
import * as store from './store.js';
import { getIn, setIn, slugify, renameKey, youtubeId } from '../shared/content-utils.mjs';
import { pickImage, thumb, thumbUrl, uploadButton, imageName } from './images.js';

const PAGE_CHOICES = [
  ['/', 'Home'], ['/our-work/', 'Our Work'], ['/clients/', 'Clients'], ['/about-us/', 'About Us'], ['/contact-us/', 'Contact'], ['/contact-us/#enquire', 'Contact: enquiry form'],
];
let uid = 0;
const nextId = () => `f${(uid += 1)}`;

function wrap(x, path, control, { id, labelTag = 'label' } = {}) {
  return h('div', { class: `field field--${x.type}`, 'data-path': path },
    x.label ? h(labelTag, { class: 'field__label', for: labelTag === 'label' ? id : undefined }, x.label, x.required || ['list', 'refs', 'checks', 'toggle', 'key'].includes(x.type) ? null : h('span', { class: 'optional' }, 'optional')) : null,
    control, x.hint ? h('p', { class: 'hint' }, x.hint) : null, h('p', { class: 'field__error', role: 'alert' }));
}

/** Films, filters and sections that are not published yet take their web address from their name as it is typed. */
function followName(content, path, x) {
  const parts = path.split('.');
  const [itemPath, listPath] = [parts.slice(0, -1).join('.'), parts.slice(0, -2).join('.')];
  const keyName = listPath === 'films' ? 'slug' : 'key';
  if (!['films', 'work.filters', 'work.groups'].includes(listPath) || !(x.key === 'title' || x.key === 'label')) return content;
  const item = getIn(content, itemPath);
  const old = item[keyName];
  if (getIn(store.get().published, listPath).some((p) => p[keyName] === old)) return content;
  const taken = new Set([...getIn(content, listPath).filter((o) => o !== item).map((o) => o[keyName]), ...(keyName === 'key' ? ['all'] : [])]);
  const wanted = slugify(item[x.key]) || old;
  const unique = !taken.has(wanted) ? wanted : [2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${wanted}-${n}`).find((k) => !taken.has(k)) || old;
  if (unique === old) return content;
  return renameKey(setIn(content, `${itemPath}.${keyName}`, unique), listPath, old, unique);
}

function typed(x, path, value) {
  const content = followName(setIn(store.get().content, path, value), path, x);
  store.commit(content, { path, redraw: false });
}

function textControl(x, path, value, { rows, type = 'text', toView = (v) => v, toValue = (v) => v, props = {} } = {}) {
  const id = nextId();
  const control = h(rows ? 'textarea' : 'input', { id, class: 'input', value: toView(value ?? ''), rows, type: rows ? undefined : type, oninput: (e) => typed(x, path, toValue(e.target.value)), ...props });
  return wrap(x, path, control, { id });
}

const lines = (value, min = 2) => Math.min(12, Math.max(min, Math.ceil(String(value || '').length / 52)));

function linkControl(x, path, value) {
  if (x.external) return textControl(x, path, value, { type: 'url', props: { placeholder: 'https://' } });
  const id = nextId();
  const { films, work } = store.get().content;
  const choices = [...PAGE_CHOICES, ...work.filters.map((f) => [`/our-work/?filter=${f.key}#work`, `Our Work: ${f.label}`]), ...films.map((f) => [`/our-work/${f.slug}/`, `Film: ${f.title}`])];
  const isKnown = choices.some(([v]) => v === value);
  const other = h('input', { class: 'input', value: value ?? '', hidden: isKnown || !value, placeholder: 'https://', 'aria-label': `${x.label}: link`, oninput: (e) => typed(x, path, e.target.value.trim()) });
  const select = h('select', { id, class: 'input', onchange: (e) => {
    other.hidden = e.target.value !== 'other';
    if (e.target.value === 'other') { other.value = ''; other.focus(); } else other.value = e.target.value;
    typed(x, path, other.value);
  } }, value ? null : h('option', { value: '' }, 'Choose a page'), ...choices.map(([v, label]) => h('option', { value: v, selected: v === value }, label)), h('option', { value: 'other', selected: !isKnown && Boolean(value) }, 'Another link…'));
  return wrap(x, path, h('div', { class: 'stack' }, select, other), { id });
}

function youtubeControl(x, path, value) {
  const id = nextId();
  const preview = h('img', { class: 'yt-thumb', alt: '', hidden: true });
  const show = (v) => { const video = youtubeId(v); preview.hidden = !video; if (video) preview.src = `https://i.ytimg.com/vi/${video}/mqdefault.jpg`; };
  show(value);
  const input = h('input', { id, class: 'input', value: value ? `https://youtu.be/${value}` : '', placeholder: 'https://www.youtube.com/watch?v=…', oninput: (e) => { show(e.target.value); typed(x, path, youtubeId(e.target.value) || e.target.value.trim()); } });
  return wrap(x, path, h('div', { class: 'stack' }, input, preview), { id });
}

function selectControl(x, path, value) {
  const id = nextId();
  const options = x.options(store.get().content);
  const isKnown = options.some((o) => o.value === value);
  return wrap(x, path, h('select', { id, class: 'input', onchange: (e) => store.setField(path, e.target.value, { redraw: false }) },
    isKnown ? null : h('option', { value: '', selected: true }, 'Choose one'), ...options.map((o) => h('option', { value: o.value, selected: o.value === value }, o.label))), { id });
}

function checksControl(x, path, value) {
  const boxes = x.options(store.get().content).map((o) => h('label', { class: 'check' },
    h('input', { type: 'checkbox', checked: value.includes(o.value), onchange: (e) => {
      const now = getIn(store.get().content, path);
      store.setField(path, e.target.checked ? [...now, o.value] : now.filter((v) => v !== o.value), { redraw: false });
    } }), o.label));
  return wrap(x, path, h('div', { class: 'checks', role: 'group', 'aria-label': x.label }, ...boxes), { labelTag: 'span' });
}

function imageControl(x, path, value) {
  const set = (id) => store.setField(path, id);
  const isMissing = !value;
  return wrap(x, path, h('div', { class: 'image' },
    h('button', { type: 'button', class: 'image__thumb', 'aria-label': `${x.label}: choose an image`, onclick: () => pickImage(x, set) }, value ? thumb(value) : h('span', { class: 'image__empty' }, 'No image')),
    h('div', { class: 'image__side' }, value ? h('span', { class: 'image__name' }, imageName(value)) : null,
      h('div', { class: 'row' }, uploadButton(x.kind, ([id]) => set(id), 'Upload new'), h('button', { type: 'button', class: 'btn', onclick: () => pickImage(x, set) }, 'Choose from site'),
        x.required || isMissing ? null : h('button', { type: 'button', class: 'btn btn--danger', onclick: () => set('') }, 'Remove')))), { labelTag: 'span' });
}

/** Click the picture to choose which part stays visible when it is cropped. */
function focusControl(x, path, value) {
  const imgPath = [...path.split('.').slice(0, -1), x.img].join('.');
  const m = store.media()[getIn(store.get().content, imgPath)];
  if (!m) return null;
  const [px, py] = (value || '50% 50%').split(' ').map((n) => Number.parseFloat(n));
  const dot = h('span', { class: 'focus__dot', style: `left:${px}%;top:${py}%` });
  const put = (left, top) => {
    dot.style.left = `${left}%`;
    dot.style.top = `${top}%`;
    store.setField(path, left === 50 && top === 50 ? '' : `${left}% ${top}%`, { redraw: false });
  };
  const clamp = (n) => Math.min(100, Math.max(0, Math.round(n)));
  const box = h('button', { type: 'button', class: 'focus', 'aria-label': `${x.label}. Use the arrow keys to move the point.`,
    onclick: (e) => { if (!e.detail) return; const r = box.getBoundingClientRect(); put(clamp(((e.clientX - r.left) / r.width) * 100), clamp(((e.clientY - r.top) / r.height) * 100)); },
    onkeydown: (e) => {
      const step = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
      if (!step) return;
      e.preventDefault();
      put(clamp(Number.parseFloat(dot.style.left) + step[0]), clamp(Number.parseFloat(dot.style.top) + step[1]));
    } }, h('img', { src: thumbUrl(m), alt: '' }), dot);
  return wrap({ ...x, hint: 'Click the most important spot. It stays in view when the picture is cropped.' }, path, box, { labelTag: 'span' });
}

/** An ordered pick from things that exist elsewhere, such as the films on the home page. */
function refsControl(x, path, value) {
  const options = x.options(store.get().content);
  const chosen = value.map((v) => options.find((o) => o.value === v)).filter(Boolean);
  const set = (items) => store.setField(path, items.map((o) => o.value));
  const move = (i, by) => { const next = chosen.filter((_, n) => n !== i); set([...next.slice(0, i + by), chosen[i], ...next.slice(i + by)]); };
  const films = store.get().content.films;
  const rows = chosen.map((o, i) => h('li', { class: 'ref' }, thumb(o.img || films.find((f) => f.slug === o.value)?.img || ''), h('span', { class: 'ref__label' }, o.label),
    iconButton('up', `Move ${o.label} up`, () => move(i, -1), { disabled: i === 0 }), iconButton('down', `Move ${o.label} down`, () => move(i, 1), { disabled: i === chosen.length - 1 }),
    iconButton('close', `Remove ${o.label}`, () => set(chosen.filter((_, n) => n !== i)))));
  const left = options.filter((o) => !value.includes(o.value));
  const add = left.length && chosen.length < x.max ? h('select', { class: 'input', 'aria-label': `Add a ${x.one}`, onchange: (e) => set([...chosen, options.find((o) => o.value === e.target.value)]) },
    h('option', { value: '', selected: true }, `Add a ${x.one}…`), ...left.map((o) => h('option', { value: o.value }, o.label))) : null;
  return wrap(x, path, h('div', { class: 'stack' }, h('ul', { class: 'refs' }, ...rows), add), { labelTag: 'span' });
}

const CONTROLS = {
  text: (x, p, v) => textControl(x, p, v),
  email: (x, p, v) => textControl(x, p, v, { type: 'email', toValue: (t) => t.trim() }),
  tel: (x, p, v) => textControl(x, p, v, { type: 'tel' }),
  area: (x, p, v) => textControl(x, p, v, { rows: lines(v) }),
  rich: (x, p, v) => textControl(x, p, v, { rows: lines(v) }),
  heading: (x, p, v) => textControl(x, p, v, { rows: Math.max(2, String(v || '').split('|').length), toView: (t) => t.split('|').join('\n'), toValue: (t) => t.split(/\r?\n/).filter((l) => l.trim()).join('|') }),
  number: (x, p, v) => textControl(x, p, v, { type: 'number', toValue: (t) => (t === '' ? '' : Number(t)), props: { min: x.min, max: x.max, step: 1 } }),
  date: (x, p, v) => textControl(x, p, v, { type: 'date', toView: (t) => t.slice(0, 10) }),
  link: linkControl, youtube: youtubeControl, select: selectControl, checks: checksControl, image: imageControl, focus: focusControl, refs: refsControl,
  key: (x, p, v) => (x.silent ? null : wrap(x, p, h('p', { class: 'readonly' }, `${x.prefix || ''}${v}/`), { labelTag: 'span' })),
};
export const control = (x, path, value) => CONTROLS[x.type](x, path, value);
