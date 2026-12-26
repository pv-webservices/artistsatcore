/** What is being edited: the published site, the draft on top of it, undo steps, and a copy kept in this browser. */
import { getIn, setIn, mergeChanges } from '../shared/content-utils.mjs';
import { validateContent } from '../shared/validate.mjs';
import { PAGES, sectionFields, joinPath } from '../shared/schema.mjs';

const DRAFT_KEY = 'aac-admin-draft';
const UNDO_LIMIT = 100;
const TYPING_GAP = 1200;

let state = { published: null, base: '', content: null, serverMedia: {}, uploads: {}, deletions: [], past: [], future: [], email: '' };
let lastEdit = { path: '', at: 0 };
let draftSaved = true;
const listeners = new Set();

export const get = () => state;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const isDraftSaved = () => draftSaved;

const sameJson = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
export const isDirty = () => state.deletions.length > 0 || !sameJson(state.content, state.published);

/** All images: the published list, plus uploads from this session with the small copy that stands in until they are live. */
export function media() {
  const uploaded = Object.fromEntries(Object.entries(state.uploads).map(([id, u]) => {
    const isBrand = u.entry.kind === 'brand';
    return [id, { ...u.entry, preview: u.preview, ...(isBrand ? { ink: u.preview, light: u.previewLight } : {}) }];
  }));
  return Object.fromEntries(Object.entries({ ...state.serverMedia, ...uploaded }).filter(([id]) => !state.deletions.includes(id)));
}

function saveDraft() {
  try {
    if (!isDirty()) localStorage.removeItem(DRAFT_KEY);
    else {
      const { base, published, content, uploads, deletions } = state;
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ base, published, content, uploads, deletions }));
    }
    draftSaved = true;
  } catch {
    draftSaved = false; // Storage full or blocked. The top bar tells the editor to keep the tab open.
  }
}
function readDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
    return draft?.content && draft.published ? draft : null;
  } catch {
    return null;
  }
}

function update(next, info = {}) {
  state = { ...state, ...next };
  saveDraft();
  listeners.forEach((fn) => fn(info));
}
const snapshot = () => ({ content: state.content, deletions: state.deletions });

/** Replaces the draft as one undo step. `redraw` rebuilds the form; plain typing leaves it alone. */
export function commit(content, { path = '', redraw = true, deletions = state.deletions } = {}) {
  const now = Date.now();
  const isTyping = !redraw && path === lastEdit.path && now - lastEdit.at < TYPING_GAP;
  lastEdit = { path: redraw ? '' : path, at: now };
  update({ content, deletions, past: isTyping ? state.past : [...state.past, snapshot()].slice(-UNDO_LIMIT), future: [] }, { redraw });
}
export const setField = (path, value, opts) => commit(setIn(state.content, path, value), { path, ...opts });

export function undo() {
  if (!state.past.length) return;
  lastEdit = { path: '', at: 0 };
  update({ ...state.past.at(-1), past: state.past.slice(0, -1), future: [snapshot(), ...state.future] }, { redraw: true });
}
export function redo() {
  if (!state.future.length) return;
  update({ ...state.future[0], past: [...state.past, snapshot()], future: state.future.slice(1) }, { redraw: true });
}
export const discard = () => commit(state.published, { deletions: [] });

export const addUpload = ({ id, ...upload }) => update({ uploads: { ...state.uploads, [id]: upload }, deletions: state.deletions.filter((d) => d !== id) });
export function deleteImage(id) {
  commit(state.content, { deletions: [...state.deletions, id] });
}

/** Loads the published site. A draft left in this browser is put back, on top of anything published since. */
export function start({ content, media: serverMedia, base, email }) {
  const draft = state.content && isDirty() ? { ...state } : readDraft();
  const uploads = { ...state.uploads, ...(draft?.uploads || {}) };
  const merged = draft ? mergeChanges(draft.published, draft.content, content) : content;
  const known = { ...serverMedia, ...Object.fromEntries(Object.entries(uploads).map(([id, u]) => [id, u.entry])) };
  const ready = draft ? validateContent(merged, known, content).content : content;
  update({
    published: content, content: ready, serverMedia, base, email, uploads,
    deletions: (draft?.deletions || []).filter((id) => Object.hasOwn(serverMedia, id)), past: [], future: [],
  }, { redraw: true });
  return { restored: Boolean(draft) && isDirty(), merged: Boolean(draft) && draft.base !== base };
}

/** After publishing: what was sent is now the published version. Edits typed while it was sending stay in the draft. */
export function markPublished({ content, media: serverMedia, base }, sent) {
  update({ published: content, serverMedia, base, content: state.content === sent.content ? content : mergeChanges(sent.content, state.content, content),
    deletions: state.deletions.filter((id) => !sent.deletions.includes(id)), past: [], future: [] }, { redraw: true });
}

export const check = () => validateContent(state.content, media());
export const newTickets = () => Object.entries(state.uploads).filter(([id]) => !Object.hasOwn(state.serverMedia, id)).map(([, u]) => u.ticket);

/** "Home: Opening film and headline", for each part that differs from the published site. */
export function changedParts() {
  const parts = PAGES.flatMap((page) => page.sections
    .filter((s) => sectionFields(s).some((x) => {
      const path = joinPath(s.path, x.key);
      return !sameJson(getIn(state.content, path), getIn(state.published, path));
    }))
    .map((s) => (page.label === s.label ? page.label : `${page.label}: ${s.label}`)));
  return state.deletions.length ? [...parts, `Images: ${state.deletions.length} deleted`] : parts;
}
