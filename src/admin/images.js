/** Picking, uploading and managing images. */
import { h, iconButton, openDialog, toast } from './dom.js';
import * as store from './store.js';
import { uploadImage } from './api.js';
import { acceptsImage, imageKind } from '../shared/validate.mjs';
import { mediaUsage } from '../shared/content-utils.mjs';
import { PAGES, sectionFields, joinPath } from '../shared/schema.mjs';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/svg+xml,image/avif,image/gif';
const KIND_LABELS = { photo: 'Photos and covers', logo: 'Client logos', brand: 'Site logo', icon: 'Tab icon', share: 'Shared link picture' };

export function thumbUrl(m) {
  if (!m) return '';
  if (m.preview) return m.preview;
  if (m.logo) return `/media/${m.slug}.webp`;
  if (m.kind) return m.ink || m.large || m.share;
  return `/media/${m.slug}-${m.widths[0]}.webp`;
}

export const imageName = (id) => id.replace(/^up-/, '').replace(/-[0-9a-f]{10}$/, '').replace(/\.[a-z]+$/i, '').replace(/^(yt\/|logo-|cover-)/, '').replace(/[-_]+/g, ' ');

export const thumb = (id, m = store.media()[id]) =>
  h('span', { class: `thumb${m && (m.logo || m.kind === 'brand') ? ' thumb--logo' : ''}` }, m ? h('img', { src: thumbUrl(m), alt: '', loading: 'lazy' }) : null);

/** A button that opens the file chooser, uploads, and hands back the new image's id. */
export function uploadButton(kind, onUploaded, label = 'Upload new', { multiple = false, cls = 'btn' } = {}) {
  const input = h('input', { type: 'file', accept: ACCEPT, hidden: true, multiple });
  const button = h('button', { type: 'button', class: cls, onclick: () => input.click() }, label);
  input.addEventListener('change', async () => {
    const files = [...input.files];
    input.value = '';
    if (!files.length) return;
    button.disabled = true;
    const ids = [];
    for (const [i, file] of files.entries()) {
      button.textContent = files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : 'Uploading…';
      try {
        const uploaded = await uploadImage(file, kind);
        store.addUpload(uploaded);
        ids.push(uploaded.id);
      } catch (err) {
        if (err.status === 401) window.dispatchEvent(new Event('admin:signin'));
        toast(files.length > 1 ? `${file.name}: ${err.message}` : err.message);
      }
    }
    button.disabled = false;
    button.textContent = label;
    if (ids.length) onUploaded(ids);
  });
  return h('span', { class: 'upload' }, button, input);
}

export function pickImage(field, onPick) {
  const pick = (close) => (id) => { close(); onPick(id); };
  openDialog(field.kind === 'logo' ? 'Choose a logo' : 'Choose an image', (close) => {
    const all = Object.entries(store.media()).filter(([, m]) => acceptsImage(field, m)).reverse();
    const grid = h('div', { class: 'picker' });
    const draw = (query = '') => {
      const found = all.filter(([id]) => imageName(id).toLowerCase().includes(query.toLowerCase()));
      grid.replaceChildren(...(found.length ? found.map(([id, m]) => h('button', { type: 'button', class: 'picker__item', onclick: () => pick(close)(id) }, thumb(id, m), h('span', {}, imageName(id))))
        : [h('p', { class: 'empty' }, 'No image has that name. Try another word, or upload a new one.')]));
    };
    draw();
    return [
      h('div', { class: 'picker__bar' },
        h('input', { type: 'search', class: 'input', placeholder: 'Search by name', 'aria-label': 'Search images', oninput: (e) => draw(e.target.value) }),
        uploadButton(field.kind, ([id]) => pick(close)(id), 'Upload new', { cls: 'btn btn--solid' })),
      field.hint ? h('p', { class: 'hint' }, field.hint) : null,
      grid,
    ];
  }, { wide: true });
}

const FIELD_PLACES = PAGES.flatMap((page) => page.sections.flatMap((section) =>
  sectionFields(section).map((x) => ({ page, section, root: joinPath(section.path, x.key) }))));

/** The page and section that hold a content path. For the path of a whole section, its first field. */
export function whereIs(path) {
  const holding = FIELD_PLACES.filter(({ root }) => path === root || path.startsWith(`${root}.`)).sort((a, b) => b.root.length - a.root.length)[0];
  return holding || FIELD_PLACES.find(({ root }) => root.startsWith(`${path}.`) && !root.endsWith('.hidden')) || null;
}

/** The Images page: everything uploaded, where it is used, and delete for what is not. */
export function imagesPage({ goTo }) {
  const media = store.media();
  const usage = mediaUsage(store.get().content, media);
  const groups = Object.keys(KIND_LABELS).map((kind) => [kind, Object.entries(media).filter(([, m]) => imageKind(m) === kind)]).filter(([, items]) => items.length);
  const remove = (id) => {
    store.deleteImage(id);
    toast('Image deleted. It leaves the site when you publish.', { label: 'Undo', run: store.undo });
  };
  const card = ([id, m]) => {
    const places = (usage[id] || []).map((path) => ({ path, at: whereIs(path) })).filter((p) => p.at);
    const labels = [...new Map(places.map((p) => [`${p.at.page.label}: ${p.at.section.label}`, p.path]))];
    return h('li', { class: 'asset' }, thumb(id, m), h('div', { class: 'asset__body' }, h('b', {}, imageName(id)),
      ...labels.map(([label, path]) => h('button', { type: 'button', class: 'link-btn', onclick: () => goTo(path) }, label)),
      labels.length ? null : h('span', { class: 'hint' }, 'Not used')),
    labels.length || !(m.uploaded || imageKind(m) === 'photo' || m.logo) ? null : iconButton('trash', `Delete ${imageName(id)}`, () => remove(id)));
  };
  return h('div', { class: 'page' },
    h('p', { class: 'intro' }, 'Every image the site can use. To delete one that is in use, first choose another image where it appears.'),
    h('div', { class: 'row' }, uploadButton('cover', (ids) => toast(ids.length > 1 ? `${ids.length} images uploaded.` : 'Image uploaded.'), 'Upload photos', { multiple: true, cls: 'btn btn--solid' }),
      h('span', { class: 'hint' }, 'A new image is saved to the site once a page uses it.')),
    ...groups.map(([kind, items]) => h('section', { class: 'assets' }, h('h2', {}, KIND_LABELS[kind], h('small', {}, String(items.length))), h('ul', { class: 'assets__grid' }, ...items.map(card)))));
}
