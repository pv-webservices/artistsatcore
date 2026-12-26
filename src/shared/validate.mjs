/** Checks content against the schema. Runs in the browser before publishing and again on the server. */
import { PAGES, sectionFields, joinPath } from './schema.mjs';
import { getIn, setIn, isEmail, isSafeHref } from './content-utils.mjs';

const MAX = { text: 300, heading: 200, area: 2000, rich: 4000, link: 600, email: 200, tel: 30 };
const KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FOCUS = /^\d{1,3}(?:\.\d+)?% \d{1,3}(?:\.\d+)?%$/;
const DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2}))?$/;
const STRINGS = new Set(['text', 'heading', 'area', 'rich', 'link', 'email', 'tel', 'youtube', 'image', 'focus', 'key', 'date', 'select']);
const IMAGE_KINDS = { cover: 'photo', photo: 'photo' };

export const imageKind = (m) => (m.logo ? 'logo' : m.kind || 'photo');
export const acceptsImage = (field, m) => imageKind(m) === (IMAGE_KINDS[field.kind] || field.kind);

/** Returns the problem with a filled-in string value, or ''. */
function stringProblem(x, v, { content, media }) {
  if (v.length > (x.max || MAX[x.type] || 300)) return `Keep this under ${x.max || MAX[x.type] || 300} characters.`;
  switch (x.type) {
    case 'email': return isEmail(v) ? '' : 'Enter a full email address.';
    case 'tel': return v.replace(/\D/g, '').length >= 7 && /^[\d+()\-\s]+$/.test(v) ? '' : 'Enter a full phone number.';
    case 'link':
      if (x.external) return /^https:\/\//.test(v) && isSafeHref(v) ? '' : 'Paste the full link, starting with https://';
      return isSafeHref(v) ? '' : 'Use a page like /our-work/ or a full link starting with https://';
    case 'youtube': return /^[\w-]{11}$/.test(v) ? '' : 'This is not a YouTube link.';
    case 'image':
      if (!Object.hasOwn(media, v)) return 'This image no longer exists. Choose another one.';
      return acceptsImage(x, media[v]) ? '' : 'This image is the wrong type for this spot.';
    case 'focus': return FOCUS.test(v) ? '' : 'Pick the point again.';
    case 'key': return KEY.test(v) ? '' : 'The name needs at least one letter or number.';
    case 'date': return DATE.test(v) && !Number.isNaN(Date.parse(v)) ? '' : 'Choose a date.';
    case 'select': return x.options(content).some((o) => o.value === v) ? '' : 'Choose one from the list.';
    default: return x.pattern && !new RegExp(x.pattern).test(v) ? x.patternHint : '';
  }
}

function cleanNumber(x, value, fail) {
  if (value === '' || value == null) {
    if (x.required) fail(`Add the ${x.label.toLowerCase()}.`);
    return '';
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < x.min || n > x.max) fail(`Enter a whole number from ${x.min} to ${x.max}.`);
  return n;
}

function cleanList(x, value, path, ctx, fail) {
  const items = Array.isArray(value) ? value : [];
  if (items.length < (x.min || 0)) fail(`Keep at least ${x.min} ${x.one}.`);
  if (items.length > x.max) fail(`Keep this to ${x.max} or fewer.`);
  const kept = items.slice(0, x.max);
  if (x.of) return kept.map((v, i) => cleanField(x.of, v, `${path}.${i}`, ctx));
  const cleaned = kept.map((v, i) => cleanFields(x.fields, v, `${path}.${i}`, ctx));
  const keyField = x.fields.find((k) => k.type === 'key');
  if (keyField) {
    const seen = new Set();
    cleaned.forEach((item, i) => {
      const key = item[keyField.key];
      if (seen.has(key)) ctx.errors.push({ path: `${path}.${i}.${keyField.from}`, message: 'Another one has the same name. Change one of them.' });
      seen.add(key);
    });
  }
  return cleaned;
}

function cleanField(x, value, path, ctx) {
  const fail = (message) => ctx.errors.push({ path, message });
  if (x.type === 'toggle') return value === true;
  if (x.type === 'number') return cleanNumber(x, value, fail);
  if (x.type === 'list') return cleanList(x, value, path, ctx, fail);
  if (x.type === 'refs' || x.type === 'checks') {
    // Picks that point at something deleted are dropped quietly: the item they named is gone.
    const allowed = new Set(x.options(ctx.content).map((o) => o.value));
    return [...new Set(Array.isArray(value) ? value : [])].filter((v) => allowed.has(v)).slice(0, x.max || 100);
  }
  if (!STRINGS.has(x.type)) throw new Error(`Unknown field type: ${x.type}`);
  const v = typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '';
  if (!v) {
    if (x.required) fail(x.type === 'image' ? 'Choose an image.' : 'This cannot be empty.');
    return '';
  }
  const problem = stringProblem(x, v, ctx);
  if (problem) fail(problem);
  return v;
}

const cleanFields = (fields, value, path, ctx) =>
  Object.fromEntries(fields.map((x) => [x.key, cleanField(x, value?.[x.key], joinPath(path, x.key), ctx)]));

/**
 * @returns {{content: object, errors: {path: string, message: string}[]}} content holds only fields the schema knows,
 * laid over `base` so key order stays stable and saved changes read well in the history.
 */
export function validateContent(content, media, base = content) {
  const ctx = { content, media, errors: [] };
  const cleaned = PAGES.flatMap((p) => p.sections).reduce((out, section) => {
    const source = section.path ? getIn(content, section.path) : content;
    return sectionFields(section).reduce((acc, x) => {
      const path = joinPath(section.path, x.key);
      return setIn(acc, path, cleanField(x, source?.[x.key], path, ctx));
    }, out);
  }, base);
  return { content: cleaned, errors: ctx.errors };
}
