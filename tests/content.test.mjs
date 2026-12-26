import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dropFilm, getIn, isSafeHref, mediaFiles, mediaUsage, mergeChanges, renameKey, setIn, slugify, youtubeId } from '../src/shared/content-utils.mjs';
import { validateContent } from '../src/shared/validate.mjs';
import { siteContent, siteMedia } from './helpers.mjs';

const errorsAfter = (path, value) => validateContent(setIn(siteContent(), path, value), siteMedia()).errors.map((e) => e.path);

test('the content in the project is valid and the schema covers every key of it', () => {
  const content = siteContent();
  const { content: cleaned, errors } = validateContent(content, siteMedia(), {});
  assert.deepEqual(errors, []);
  assert.deepEqual(cleaned, content);
});

test('setIn copies instead of changing the original, and keeps arrays as arrays', () => {
  const before = { a: [{ b: 1 }, { b: 2 }], c: {} };
  const after = setIn(before, 'a.1.b', 9);
  assert.equal(getIn(after, 'a.1.b'), 9);
  assert.equal(before.a[1].b, 2);
  assert.ok(Array.isArray(after.a));
  assert.equal(after.c, before.c);
});

test('setIn refuses paths that reach into object internals', () => {
  assert.throws(() => setIn({}, '__proto__.x', 1));
  assert.throws(() => getIn({}, 'constructor.name'));
});

test('YouTube links in every common form give the id', () => {
  const id = 'OMskj5vWGdw';
  const good = [
    id, `https://youtu.be/${id}?t=3`, `https://www.youtube.com/watch?v=${id}`, `https://www.youtube.com/watch?list=x&v=${id}&t=1s`,
    `https://youtube.com/shorts/${id}`, `https://www.youtube-nocookie.com/embed/${id}`,
  ];
  good.forEach((link) => assert.equal(youtubeId(link), id, link));
  const bad = ['', 'https://vimeo.com/1234', 'https://www.youtube.com/watch?v=short', `https://youtu.be/${id}extra`];
  bad.forEach((link) => assert.equal(youtubeId(link), '', link));
});

test('links that could run code or leave the site by a trick are refused', () => {
  const good = ['/our-work/', '/our-work/?filter=ai#work', '#top', 'https://example.com/a?b=1&c=2', 'mailto:a@b.co', 'tel:+911234567'];
  good.forEach((x) => assert.ok(isSafeHref(x), x));
  const bad = ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', '//evil.example', '/\\evil.example', 'https://a.co/"onclick="x', ' /x', ''];
  bad.forEach((x) => assert.ok(!isSafeHref(x), x));
});

test('names become clean web addresses', () => {
  assert.equal(slugify('  Nestlé & Friends: Part 2! '), 'nestle-and-friends-part-2');
  assert.equal(slugify('हिन्दी'), '');
});

test('validation points at the field that is wrong', () => {
  const cases = [
    ['films.0.title', ''], ['films.0.id', 'nope'], ['films.0.duration', '1.54'], ['films.0.year', 20.5], ['films.0.group', 'gone'],
    ['films.0.img', 'not-there'], ['films.0.img', 'logo-dlf'], ['home.tiles.items.0.href', 'javascript:alert(1)'],
    ['settings.enquiry.to', 'not-an-email'], ['home.hero.stills.0.pos', '50%;background:url(x)'], ['nav', []],
  ];
  cases.forEach(([path, value]) => assert.deepEqual(errorsAfter(path, value), [path], `${path} = ${value}`));
});

test('two films cannot share a page address, and an address cannot climb out of its folder', () => {
  const { films } = siteContent();
  assert.ok(errorsAfter('films.1.slug', films[0].slug).includes('films.1.title'));
  assert.ok(errorsAfter('films.0.slug', '../../x').includes('films.0.slug'));
});

test('unknown keys are dropped and wrong types do not get through', () => {
  const quote = { hidden: 'yes', title: ['x'], sub: 5, extra: 1 };
  const { content } = validateContent({ ...siteContent(), quote }, siteMedia(), {});
  assert.deepEqual(content.quote, { hidden: false, title: '', sub: '' });
});

test('picks that point at a deleted film are dropped quietly', () => {
  const { content, errors } = validateContent(setIn(siteContent(), 'home.latest.films', ['gone', 'ai-showreel']), siteMedia());
  assert.deepEqual(content.home.latest.films, ['ai-showreel']);
  assert.deepEqual(errors, []);
});

test('merging keeps both people’s edits, and mine wins where both changed the same field', () => {
  const origin = { a: 1, b: { c: 1, d: 1 }, list: [1] };
  const mine = { a: 2, b: { c: 1, d: 5 }, list: [1, 2] };
  const theirs = { a: 1, b: { c: 7, d: 6 }, list: [1] };
  assert.deepEqual(mergeChanges(origin, mine, theirs), { a: 2, b: { c: 7, d: 5 }, list: [1, 2] });
});

test('renaming and deleting a film follows it to the home page', () => {
  const content = siteContent();
  const renamed = renameKey(content, 'films', 'ai-showreel', 'new-name');
  assert.ok(renamed.home.latest.films.includes('new-name'));
  assert.ok(renamed.home.hero.stills.some((s) => s.slug === 'new-name'));
  const dropped = dropFilm(content, 'ai-showreel');
  assert.ok(!dropped.home.latest.films.includes('ai-showreel'));
  assert.ok(!dropped.home.hero.stills.some((s) => s.slug === 'ai-showreel'));
});

test('image files and usage are found', () => {
  assert.deepEqual(mediaFiles({ slug: 'x', widths: [1, 2], share: 'x-share.jpg' }), ['x-share.jpg', 'x-1.webp', 'x-2.webp']);
  assert.deepEqual(mediaFiles({ slug: 'l', widths: [9], logo: true }), ['l.webp']);
  assert.deepEqual(mediaFiles({ kind: 'share', share: '/og-image.jpg' }), []);
  assert.ok(mediaUsage(siteContent(), siteMedia())['logo-dlf'].some((p) => p.startsWith('home.band.logos.')));
});
