import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyContent } from '../src/build/site-data.mjs';
import { PAGE_IDS, pageBody, pageHtmlHead, filmBody, filmHead } from '../src/build/compose.mjs';
import { setIn } from '../src/shared/content-utils.mjs';
import { PAGES, joinPath, sectionFields } from '../src/shared/schema.mjs';
import { siteContent, siteMedia } from './helpers.mjs';

const media = siteMedia();
const EVIL = '"><script>alert(1)</script>';
const TYPED = new Set(['text', 'area', 'heading', 'rich', 'link', 'email', 'tel', 'youtube', 'focus']);

const render = (content, page, opts) => {
  applyContent(content, media, opts);
  return pageHtmlHead({ page }) + pageBody({ page });
};

test('every page and film renders with no leftovers', () => {
  const content = siteContent();
  const pages = PAGE_IDS.map((page) => render(content, page));
  const films = content.films.map(({ slug }) => filmHead({ slug }) + filmBody({ slug }));
  [...pages, ...films].forEach((html) => assert.doesNotMatch(html, /undefined|NaN|\[object|data-edit/));
});

/** Puts hostile text in every field a person can type in. Picks and images keep their real values. */
function hostileValue(field, value) {
  if (field.type === 'list') return value.map((item) => (field.of ? hostileValue(field.of, item) : hostileItem(field.fields, item)));
  return TYPED.has(field.type) ? EVIL : value;
}
const hostileItem = (fields, item) => ({ ...item, ...Object.fromEntries(fields.map((f) => [f.key, hostileValue(f, item[f.key])])) });

test('text is escaped everywhere it is shown, also inside the data Google reads', () => {
  const hostile = PAGES.flatMap((p) => p.sections).reduce((content, section) => {
    const source = section.path ? section.path.split('.').reduce((o, k) => o[k], content) : content;
    return sectionFields(section).reduce((c, f) => setIn(c, joinPath(section.path, f.key), hostileValue(f, source[f.key])), content);
  }, siteContent());
  const { slug } = hostile.films[0];
  const pages = PAGE_IDS.map((page) => render(hostile, page));
  const html = [...pages, filmHead({ slug }), filmBody({ slug })].join('');
  assert.ok(html.includes('&lt;script&gt;alert(1)'));
  assert.ok(!html.includes('<script>alert(1)'));
});

test('removed sections disappear, and empty lists do not leave an empty section', () => {
  const content = siteContent();
  const hidden = ['home.tiles', 'home.latest', 'home.band', 'quote'].reduce((c, p) => setIn(c, `${p}.hidden`, true), content);
  assert.doesNotMatch(render(hidden, 'home'), /class="(tiles|latest|band|quote) /);
  const empty = setIn(setIn(content, 'home.latest.films', []), 'home.band.logos', []);
  assert.doesNotMatch(render(empty, 'home'), /class="(latest|band) /);
  assert.doesNotMatch(render(setIn(content, 'contact.faq.hidden', true), 'contact'), /FAQPage/);
});

test('home still works with no pictures behind the headline', () => {
  assert.doesNotMatch(render(setIn(siteContent(), 'home.hero.stills', []), 'home'), /data-hero|site-header--over/);
});

test('links in text work and unsafe ones stay as plain text', () => {
  const html = render(setIn(siteContent(), 'about.intro.body', '[good](/clients/) [bad](javascript:alert(1))'), 'about');
  assert.match(html, /<a class="inline-link" href="\/clients\/">good<\/a>/);
  assert.doesNotMatch(html, /href="javascript/);
});

test('preview marks editable parts and tolerates an unfinished film; the live build does not', () => {
  const content = siteContent();
  const unfinished = { ...content.films[0], slug: 'new-film', img: '', id: '', duration: '', client: '' };
  const draft = { ...content, films: [unfinished, ...content.films] };
  assert.match(render(draft, 'home', { preview: true }), /data-edit="home\.hero\.title"/);
  assert.match(filmBody({ slug: 'new-film' }), /Choose%20an%20image/);
  applyContent(draft, media);
  assert.throws(() => filmBody({ slug: 'new-film' }), /Unknown image/);
});
