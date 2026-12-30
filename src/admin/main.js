/** The admin panel: sign in, choose a page, edit it beside a live preview, publish. */
import * as api from './api.js';
import * as store from './store.js';
import { h, iconButton, openDialog, toast } from './dom.js';
import { pageForm, refreshTitles, revealField, setFilmListener, showErrors, unfold } from './form.js';
import { imagesPage, whereIs } from './images.js';
import { createPreview } from './preview.js';
import { validateContent } from '../shared/validate.mjs';
import { PAGES } from '../shared/schema.mjs';

const app = document.querySelector('#app');
const PREVIEW_DELAY = 140;
const DEPLOY_CHECK_MS = 5000;
const DEPLOY_WAIT_MS = 10 * 60 * 1000;

let ui = null; // elements of the open editor
let view = { id: 'home', film: null };
let errors = [];
let previewTimer = null;

/* ---------- Sign in ---------- */
function signInForm(onDone) {
  const error = h('p', { class: 'field__error', role: 'alert' });
  const button = h('button', { class: 'btn btn--solid', type: 'submit' }, 'Sign in');
  const input = (type, name, label, autocomplete) => h('label', { class: 'field' }, h('span', { class: 'field__label' }, label), h('input', { class: 'input', type, name, autocomplete, required: true }));
  return h('form', { class: 'signin__form', onsubmit: async (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    button.disabled = true;
    error.textContent = '';
    try {
      await api.login(data.get('email'), data.get('password'));
      onDone();
    } catch (err) {
      error.textContent = err.message;
    } finally {
      button.disabled = false;
    }
  } }, input('email', 'email', 'Email', 'username'), input('password', 'password', 'Password', 'current-password'), error, button);
}

function showSignIn() {
  if (ui) {
    // Signed out in the middle of editing: sign in on top, the work underneath is untouched.
    if (!document.querySelector('.signin__form')) openDialog('Sign in again to continue', (close) => signInForm(() => { close(); toast('You are signed in. Your changes are still here.'); }));
    return;
  }
  app.replaceChildren(h('main', { class: 'signin' }, h('img', { src: '/media/logo-ink.webp', alt: 'Artists at Core Films', width: 150 }), h('h1', {}, 'Site editor'), signInForm(boot)));
}
window.addEventListener('admin:signin', showSignIn);

/** Runs an API call; an expired session brings up the sign-in box, other problems show as a message. */
async function attempt(run) {
  try {
    return await run();
  } catch (err) {
    if (err.status === 401) showSignIn();
    else toast(err.message);
    return null;
  }
}

/* ---------- Editor ---------- */
const currentPage = () => PAGES.find((p) => p.id === view.id);

function previewView() {
  const { content } = store.get();
  const film = view.id === 'films' && view.film ? content.films[Number(view.film.split('.')[1])] : null;
  if (film) return { page: 'film', slug: film.slug };
  const page = currentPage();
  if (!page) return { page: 'home' };
  return { page: page.id === 'films' ? 'work' : page.preview || page.id };
}
function drawPreview() {
  clearTimeout(previewTimer);
  previewTimer = null;
  ui.preview.update({ ...previewView(), content: store.get().content, media: store.media() });
}

function drawForm() {
  const y = ui.form.scrollTop;
  const page = currentPage();
  const label = page?.label || { images: 'Images', history: 'History' }[view.id];
  ui.title.textContent = label;
  ui.root.classList.toggle('is-wide', !page);
  if (view.id === 'images') ui.form.replaceChildren(imagesPage({ goTo }));
  else if (page) ui.form.replaceChildren(pageForm(page));
  if (page) showErrors(ui.form, errors);
  ui.form.scrollTop = y;
  document.title = `${label} | Site editor`;
}

function drawBar() {
  const dirty = store.isDirty();
  const { past, future } = store.get();
  ui.undo.disabled = !past.length;
  ui.redo.disabled = !future.length;
  ui.publish.disabled = !dirty;
  ui.discard.hidden = !dirty;
  const saved = store.isDraftSaved() ? 'Changes not published yet' : 'Not published. Keep this tab open: this browser cannot store your draft.';
  ui.status.textContent = dirty ? saved : ui.liveNote || 'No changes to publish';
  ui.status.classList.toggle('is-dirty', dirty);
}

function drawNav() {
  const item = (id, label) => h('li', {}, h('button', { type: 'button', class: 'nav__item', 'aria-current': view.id === id ? 'page' : undefined, onclick: () => openPage(id) }, label));
  const groupOf = (ids) => PAGES.filter((p) => ids.includes(p.id)).map((p) => item(p.id, p.label));
  const ids = PAGES.map((p) => p.id);
  const wide = ['details', 'site'];
  ui.nav.replaceChildren(
    h('p', { class: 'nav__head' }, 'Pages'), h('ul', {}, ...groupOf(ids.filter((id) => !wide.includes(id)))),
    h('p', { class: 'nav__head' }, 'Whole site'), h('ul', {}, ...groupOf(wide), item('images', 'Images'), item('history', 'History')));
}

function openPage(id) {
  view = { id, film: null };
  ui.form.scrollTop = 0;
  drawNav();
  drawForm();
  if (id === 'history') showHistory();
  if (currentPage()) drawPreview();
}

/** Opens whatever page holds this field and puts the cursor in it. */
function goTo(path) {
  const at = whereIs(path);
  if (!at) return;
  unfold(path);
  const film = path.match(/^films\.\d+/)?.[0] || null;
  const isSamePage = view.id === at.page.id;
  view = { id: at.page.id, film: film || (isSamePage ? view.film : null) };
  drawNav();
  drawForm();
  drawPreview();
  ui.root.classList.remove('shows-preview');
  requestAnimationFrame(() => revealField(ui.form, path));
}

async function showHistory() {
  ui.form.replaceChildren(h('p', { class: 'empty' }, 'Loading…'));
  const data = await attempt(api.loadHistory);
  if (view.id !== 'history') return;
  const versions = data?.versions || [];
  const when = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  const bringBack = async (v) => {
    const old = await attempt(() => api.loadVersion(v.id));
    if (!old) return;
    store.commit(validateContent(old.content, store.media(), store.get().published).content);
    openPage('home');
    toast('That version is open. Look it over, then publish to make it live.', { label: 'Undo', run: store.undo });
  };
  ui.form.replaceChildren(h('div', { class: 'page' }, h('p', { class: 'intro' }, 'Each time the site was published. Open an older version to bring it back. Nothing goes live until you publish.'),
    versions.length ? h('ul', { class: 'versions' }, ...versions.map((v) => h('li', {}, h('div', {}, h('b', {}, v.message.replace(/^content: /, '')), h('span', { class: 'hint' }, when.format(new Date(v.date)))),
      h('button', { type: 'button', class: 'btn', onclick: () => bringBack(v) }, 'Open this version')))) : h('p', { class: 'empty' }, 'Nothing has been published from here yet.')));
}

/* ---------- Publish ---------- */
function reportErrors(list) {
  errors = list;
  goTo(list[0].path);
  toast(list.length === 1 ? 'One field needs fixing before you can publish.' : `${list.length} fields need fixing before you can publish. This is the first.`);
}

function openPublish() {
  const problems = store.check().errors;
  if (problems.length) { reportErrors(problems); return; }
  errors = [];
  openDialog('Publish to the live site', (close) => {
    const note = h('input', { class: 'input', id: 'publish-note', maxlength: 120, placeholder: 'For example: added the new Hyundai film' });
    const button = h('button', { type: 'submit', class: 'btn btn--solid' }, 'Publish');
    return h('form', { class: 'stack', onsubmit: async (e) => {
      e.preventDefault();
      button.disabled = true;
      button.textContent = 'Publishing…';
      const isDone = await sendPublish(note.value);
      if (isDone) close();
      button.disabled = false;
      button.textContent = 'Publish';
    } }, h('p', {}, 'You changed:'), h('ul', { class: 'changes' }, ...store.changedParts().map((p) => h('li', {}, p))),
    h('label', { class: 'field__label', for: 'publish-note' }, 'Note for the history', h('span', { class: 'optional' }, 'optional')), note,
    h('div', { class: 'row row--end' }, h('button', { type: 'button', class: 'btn', onclick: close }, 'Keep editing'), button));
  });
}

/** @returns {Promise<boolean>} whether the dialog can close */
async function sendPublish(note) {
  const { content, base, deletions } = store.get();
  try {
    const result = await api.publish({ content, base, deletions, tickets: store.newTickets(), note });
    if (result.unchanged) { toast('Nothing to publish.'); return true; }
    store.markPublished(result, { content, deletions });
    watchDeploy(result.commit);
    return true;
  } catch (err) {
    if (err.status === 401) { showSignIn(); return false; }
    if (err.data?.conflict) {
      const latest = await attempt(api.loadContent);
      if (latest) { store.start(latest); toast('Someone else published while you were editing. Their changes are now included. Look it over and publish again.'); }
      return true;
    }
    if (err.data?.errors?.length) { setTimeout(() => reportErrors(err.data.errors)); return true; }
    toast(err.message);
    return false;
  }
}

/** The site rebuilds after publishing. version.json names the commit that is live. */
async function watchDeploy(commit) {
  const say = (text) => { ui.liveNote = text; drawBar(); };
  if (commit === 'local') { say('Saved to the project files'); toast('Saved to the project files on this computer.'); return; }
  say('Published. The live site updates in a few minutes…');
  const until = Date.now() + DEPLOY_WAIT_MS;
  ui.watching = commit;
  while (Date.now() < until && ui.watching === commit) {
    await new Promise((r) => { setTimeout(r, DEPLOY_CHECK_MS); });
    const live = await fetch('/version.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
    if (live?.commit === commit) { say('Live on the site'); toast('Your changes are live.'); return; }
  }
  if (ui.watching === commit) say('Published, but the live site has not updated yet. If it stays this way, ask your developer to check the latest deployment.');
}

/* ---------- Start ---------- */
function buildEditor() {
  const preview = createPreview({ onPick: goTo });
  const deviceButton = (name, label) => iconButton(name, label, () => {
    preview.setDevice(name);
    root.querySelectorAll('[data-device]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.device === name)));
  }, { 'data-device': name, 'aria-pressed': String(name === 'desktop') });
  const signOut = async () => { await attempt(api.logout); location.reload(); };

  const nav = h('nav', { class: 'nav', 'aria-label': 'Site editor' });
  const title = h('h1', {});
  const status = h('p', { class: 'status', role: 'status' });
  const undo = iconButton('undo', 'Undo', store.undo);
  const redo = iconButton('redo', 'Redo', store.redo);
  const discard = h('button', { type: 'button', class: 'btn btn--quiet', onclick: () => { store.discard(); toast('All unpublished changes dropped.', { label: 'Undo', run: store.undo }); } }, 'Drop changes');
  const publish = h('button', { type: 'button', class: 'btn btn--solid', onclick: openPublish }, 'Publish');
  const form = h('div', { class: 'form', tabindex: '-1' });
  const root = h('div', { class: 'editor' },
    h('header', { class: 'bar' }, h('img', { class: 'bar__logo', src: '/media/logo-ink.webp', alt: 'Artists at Core Films' }), status, h('div', { class: 'bar__actions' }, undo, redo, discard, publish)),
    h('aside', { class: 'side' }, nav, h('div', { class: 'side__foot' }, h('a', { class: 'link-btn', href: '/', target: '_blank', rel: 'noopener' }, 'Open the live site'), h('button', { type: 'button', class: 'link-btn', onclick: signOut }, 'Sign out'))),
    h('main', { class: 'work' }, h('div', { class: 'work__head' }, title, h('button', { type: 'button', class: 'btn preview-toggle', onclick: () => root.classList.add('shows-preview') }, 'See preview')), form),
    h('section', { class: 'preview', 'aria-label': 'Preview' }, h('div', { class: 'preview__bar' }, h('button', { type: 'button', class: 'btn preview-toggle', onclick: () => root.classList.remove('shows-preview') }, 'Back to editing'),
      h('span', { class: 'hint' }, 'Click anything in the preview to edit it'), deviceButton('desktop', 'Computer size'), deviceButton('phone', 'Phone size')), preview.el));

  ui = { root, nav, title, status, undo, redo, discard, publish, form, preview, liveNote: '' };
  form.addEventListener('focusin', (e) => {
    const path = e.target.closest('[data-path]')?.dataset.path;
    if (!path) return;
    if (previewTimer) drawPreview();
    preview.reveal(path);
  });
  setFilmListener((path) => { view = { ...view, film: path }; drawPreview(); });
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    if (e.shiftKey) store.redo(); else store.undo();
  });
  store.subscribe(({ redraw }) => {
    if (redraw && view.id !== 'history') drawForm();
    else if (currentPage()) refreshTitles(ui.form, currentPage());
    if (errors.length) { errors = store.check().errors.filter((x) => errors.some((old) => old.path === x.path)); if (currentPage()) showErrors(ui.form, errors); }
    drawBar();
    clearTimeout(previewTimer);
    previewTimer = setTimeout(drawPreview, PREVIEW_DELAY);
  });
  return root;
}

async function boot() {
  let data;
  try {
    data = await api.loadContent();
  } catch (err) {
    if (err.status === 401) { showSignIn(); return; }
    app.replaceChildren(h('main', { class: 'signin' }, h('h1', {}, 'Site editor'), h('p', {}, err.message), h('button', { type: 'button', class: 'btn btn--solid', onclick: boot }, 'Try again')));
    return;
  }
  const { restored, merged } = store.start(data);
  app.replaceChildren(buildEditor());
  drawBar();
  openPage('home');
  if (restored) toast(merged ? 'Your unpublished changes are back, on top of what was published since.' : 'Your unpublished changes are back.');
}
boot();
