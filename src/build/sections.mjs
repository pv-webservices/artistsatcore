/** Reusable page sections. Each returns static HTML; behaviour is attached in src/js. */
import { C, SITE, QUOTE_HREF, filmBySlug, clientLogos } from './site-data.mjs';
import { img, esc, ed, rich, ICONS, btn, heading } from './ui.mjs';

export const filmHref = (f) => `/our-work/${f.slug}/`;
const ytHref = (f) => `https://www.youtube.com/watch?v=${encodeURIComponent(f.id)}${f.start ? `&t=${f.start}s` : ''}`;

/** Attributes that make any element open the film in the lightbox player. */
export const playAttrs = (f) =>
  `data-video="${esc(f.id)}"${f.start ? ` data-start="${f.start}"` : ''} data-caption="${esc(`${f.title} · ${f.client}`)}"`;

/* ---------- Home hero: the text-free showreel (once a background video is set), then film stills ---------- */
export function homeHero() {
  const reel = C.home.hero;
  const L = SITE.labels;
  const reelTitle = `Showreel · ${SITE.name}`;
  const stills = reel.stills.map((s, i) => ({ ...s, i, film: filmBySlug(s.slug) })).filter((s) => s.film);
  const hasReel = Boolean(reel.background);
  const reelSlide = () => `<div class="hero__slide hero__slide--video is-active" data-hero-video="${esc(reel.background)}">
      ${img(reel.poster, { alt: '', sizes: '100vw', eager: true, priority: true, cls: 'hero__poster' })}
      <div class="hero__yt" data-hero-yt></div>
    </div>`;
  const stillSlide = (s, i) => {
    const first = i === 0 && !hasReel;
    return `<div class="hero__slide${first ? ' is-active' : ''}"${ed(`home.hero.stills.${s.i}`)}>${img(s.img, { alt: '', sizes: '100vw', pos: s.pos || '', eager: first, priority: first })}</div>`;
  };
  const slides = [...(hasReel ? [reelSlide()] : []), ...stills.map(stillSlide)].join('');
  const items = [
    ...(hasReel ? [{ title: 'Showreel', meta: SITE.name, id: reel.showreel || reel.background, caption: reelTitle }] : []),
    ...stills.map(({ film: f }) => ({ title: f.title, meta: f.client, id: f.id, start: f.start, caption: `${f.title} · ${f.client}` })),
  ];
  const dot = (m, i) =>
    `<button type="button" class="hero__dot${i === 0 ? ' is-active' : ''}" role="tab" aria-selected="${i === 0}" aria-label="${esc(m.title)}" data-hero-dot="${i}" data-title="${esc(m.title)}" data-meta="${esc(m.meta)}" data-id="${esc(m.id)}" data-start="${m.start || ''}" data-caption="${esc(m.caption)}"><i></i></button>`;

  const nowPlaying = items.length ? `
  <div class="wrap hero__foot" data-reveal>
    <button class="hero__now" type="button" data-hero-now data-video="${esc(items[0].id)}" data-caption="${esc(items[0].caption)}" aria-label="Play ${esc(items[0].title)}"${ed('home.hero.stills')}>
      <span class="hero__now-icon">${ICONS.play}</span>
      <span class="hero__now-t" data-hero-title>${esc(items[0].title)}</span>
      <span class="hero__now-meta" data-hero-meta>${esc(items[0].meta)}</span>
    </button>
    <div class="hero__dots" role="tablist" aria-label="Featured films">${items.map(dot).join('')}</div>
  </div>` : '';
  // Without any slides there is nothing for the rotation script to run on, so data-hero is left out.
  return `<section class="hero"${items.length ? ' data-hero' : ''} aria-label="Featured films">
  <div class="hero__media">${slides}</div>
  <div class="hero__scrim" aria-hidden="true"></div>
  <div class="wrap hero__inner">
    <div class="hero__content">
      <p class="hero__kicker" data-reveal${ed('home.hero.kicker')}>${esc(reel.kicker)}</p>
      ${heading(reel.title, { tag: 'h1', cls: 'h-hero hero__title', edit: 'home.hero.title' })}
      <div class="hero__ctas" data-reveal>
        ${reel.showreel ? btn(reel.button, '', { variant: 'light', icon: 'play', button: true, attrs: `data-video="${esc(reel.showreel)}" data-caption="${esc(reelTitle)}" aria-label="Watch the showreel with sound"${ed('home.hero.button')}` }) : ''}
        ${btn(L.quote, QUOTE_HREF, { variant: 'ghost-light' })}
      </div>
    </div>
  </div>${nowPlaying}
</section>`;
}

/* ---------- Film card: big 16:9 still, title, client, format, year ---------- */
export function filmCard(f, { sizes = '(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 31vw', tag = 'h3', cls = '', group = '' } = {}) {
  return `<article class="fcard${cls ? ' ' + cls : ''}" data-cats="${f.cats.join(' ')}"${group ? ` data-group="${group}"` : ''} data-reveal${ed(`films.${f.index}`)}>
  <a class="fcard__media" href="${filmHref(f)}" ${playAttrs(f)} aria-label="Play ${esc(f.title)}, ${esc(f.client)}">
    ${img(f.img, { alt: `Cover of ${f.title}`, sizes, pos: f.pos || '' })}
    <span class="fcard__play" aria-hidden="true">${ICONS.play}</span>
    ${f.duration ? `<span class="fcard__dur">${esc(f.duration)}</span>` : ''}
  </a>
  <div class="fcard__body">
    <${tag} class="fcard__title"><a href="${filmHref(f)}">${esc(f.title)}</a></${tag}>
    <p class="fcard__meta"><span>${esc(f.client)}</span>${[f.format, f.year].filter(Boolean).map((m) => `<span>${esc(m)}</span>`).join('')}</p>
  </div>
</article>`;
}

/* ---------- Home: four tiles ---------- */
export function homeTiles() {
  const { hidden, items } = C.home.tiles;
  if (hidden || !items.length) return '';
  const tile = (t, i) => `<li class="tile" data-reveal${ed(`home.tiles.items.${i}`)}>
    <a class="tile__link" href="${esc(t.href)}">
      <div class="tile__media">${img(t.img, { alt: t.alt, sizes: '(max-width: 700px) 92vw, 46vw', pos: t.pos || '' })}</div>
      <div class="tile__body">
        <span class="tile__n">0${i + 1}</span>
        <h2 class="tile__title"${ed(`home.tiles.items.${i}.title`)}>${esc(t.title)}</h2>
        <p class="tile__line"${ed(`home.tiles.items.${i}.line`)}>${esc(t.line)}</p>
      </div>
      <span class="tile__arrow" aria-hidden="true">${ICONS.arrowUp}</span>
    </a>
  </li>`;
  return `<section class="tiles section" aria-label="Explore">
  <div class="wrap"><ul class="tiles__grid">${items.map(tile).join('')}</ul></div>
</section>`;
}

/* ---------- Home: the six latest films ---------- */
export function latestFilms() {
  const { hidden, title, films: slugs } = C.home.latest;
  const films = slugs.map(filmBySlug).filter(Boolean);
  if (hidden || !films.length) return '';
  return `<section class="latest section section--line" aria-labelledby="latest-h"${ed('home.latest')}>
  <div class="wrap">
    <div class="sec-head">
      ${heading(title, { id: 'latest-h', edit: 'home.latest.title' })}
      <a class="text-link" href="/our-work/" data-reveal>${esc(SITE.labels.allWork)} ${ICONS.arrowUp}</a>
    </div>
    <div class="strip" data-strip>${films.map((f) => filmCard(f, { sizes: '(max-width: 700px) 82vw, (max-width: 1100px) 46vw, 31vw' })).join('')}</div>
  </div>
</section>`;
}

/* ---------- Client logos ---------- */
export const logoItem = ({ img: file, name }, edit = '') => `<li${edit ? ed(edit) : ''}>${img(file, { alt: name })}</li>`;

export function logoBand() {
  const { hidden, title, logos } = C.home.band;
  const known = clientLogos();
  const shown = logos.map((id) => known.find((l) => l.img === id)).filter(Boolean);
  if (hidden || !shown.length) return '';
  const list = shown.map((l) => logoItem(l)).join('');
  return `<section class="band section--line" aria-labelledby="band-h"${ed('home.band')}>
  <div class="wrap band__head">
    <h2 class="band__h" id="band-h">${esc(title)}</h2>
    <a class="text-link" href="/clients/">${esc(SITE.labels.allClients)} ${ICONS.arrowUp}</a>
  </div>
  <div class="band__track" data-band>
    <ul class="band__list">${list}</ul>
    <ul class="band__list" aria-hidden="true">${list}</ul>
  </div>
</section>`;
}

/* ---------- Get a quote ---------- */
export function quoteBand() {
  const { hidden, title, sub } = C.quote;
  if (hidden) return '';
  return `<section class="quote section" aria-labelledby="quote-h">
  <div class="wrap quote__inner">
    ${heading(title, { id: 'quote-h', cls: 'h1 quote__title', edit: 'quote.title' })}
    <div class="quote__side" data-reveal>
      <p class="quote__sub"${ed('quote.sub')}>${esc(sub)}</p>
      <div class="quote__actions">
        ${btn(SITE.labels.quote, QUOTE_HREF, { variant: 'accent' })}
        ${btn(SITE.labels.whatsapp, SITE.whatsappHref, { variant: 'outline', icon: 'whatsapp', attrs: 'target="_blank" rel="noopener"' })}
      </div>
    </div>
  </div>
</section>`;
}

/* ---------- Inner page head (white, large heading, little body text) ---------- */
export function pageHead(page) {
  const { crumb, title, lead } = C[page].head;
  return `<section class="phead">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb" data-reveal><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">${esc(crumb)}</span></nav>
    ${heading(title, { tag: 'h1', cls: 'h1 phead__title', edit: `${page}.head.title` })}
    ${lead ? `<p class="lead phead__lead" data-reveal${ed(`${page}.head.lead`)}>${rich(lead)}</p>` : ''}
  </div>
</section>`;
}

/* ---------- FAQ ---------- */
export function faq() {
  const { hidden, title, items } = C.contact.faq;
  if (hidden || !items.length) return '';
  return `<section class="faq section section--line" aria-labelledby="faq-h">
  <div class="wrap faq__grid">
    <div class="faq__intro">${heading(title, { id: 'faq-h', edit: 'contact.faq.title' })}</div>
    <div class="faq__list">${items
      .map(
        (f, i) => `<details class="faq__item" data-faq data-reveal${ed(`contact.faq.items.${i}`)}>
        <summary><span class="faq__q">${esc(f.q)}</span><span class="faq__icon" aria-hidden="true">${ICONS.plus}</span></summary>
        <div class="faq__a"><p>${rich(f.a)}</p></div>
      </details>`,
      )
      .join('')}</div>
  </div>
</section>`;
}

export { ytHref };
