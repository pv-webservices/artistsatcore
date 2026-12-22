/** Reusable page sections. Each returns static HTML; behaviour is attached in src/js. */
import {
  SITE, FAQS, LATEST, HERO_STILLS, HOME_TILES, LOGO_BAND, QUOTE_HREF, filmBySlug,
} from './site-data.mjs';
import { img, esc, ICONS, btn, heading, eyebrow } from './ui.mjs';

export const filmHref = (f) => `/our-work/${f.slug}/`;
const ytHref = (f) => `https://www.youtube.com/watch?v=${f.id}${f.start ? `&t=${f.start}s` : ''}`;

/** Attributes that make any element open the film in the lightbox player. */
export const playAttrs = (f) =>
  `data-video="${f.id}"${f.start ? ` data-start="${f.start}"` : ''} data-caption="${esc(`${f.title} · ${f.client}`)}"`;

/* ---------- Home hero: the text-free showreel (once SITE.showreel.background is set), then film stills ---------- */
export function homeHero() {
  const reel = SITE.showreel;
  const stills = HERO_STILLS.map((s) => ({ ...s, film: filmBySlug(s.slug) }));
  const hasReel = Boolean(reel.background);
  const reelSlide = () => `<div class="hero__slide hero__slide--video is-active" data-hero-video="${reel.background}">
      ${img(reel.poster, { alt: '', sizes: '100vw', eager: true, priority: true, cls: 'hero__poster' })}
      <div class="hero__yt" data-hero-yt></div>
    </div>`;
  const stillSlide = (s, i) => {
    const first = i === 0 && !hasReel;
    return `<div class="hero__slide${first ? ' is-active' : ''}">${img(s.img, { alt: '', sizes: '100vw', pos: s.pos || '', eager: first, priority: first })}</div>`;
  };
  const slides = [...(hasReel ? [reelSlide()] : []), ...stills.map(stillSlide)].join('');
  const items = [
    ...(hasReel ? [{ title: 'Showreel', meta: 'Artists at Core Films', id: reel.id, caption: 'Showreel · Artists at Core Films' }] : []),
    ...stills.map(({ film: f }) => ({ title: f.title, meta: f.client, id: f.id, start: f.start, caption: `${f.title} · ${f.client}` })),
  ];
  const dot = (m, i) =>
    `<button type="button" class="hero__dot${i === 0 ? ' is-active' : ''}" role="tab" aria-selected="${i === 0}" aria-label="${esc(m.title)}" data-hero-dot="${i}" data-title="${esc(m.title)}" data-meta="${esc(m.meta)}" data-id="${m.id}" data-start="${m.start || ''}" data-caption="${esc(m.caption)}"><i></i></button>`;

  return `<section class="hero" data-hero aria-label="Featured films">
  <div class="hero__media">${slides}</div>
  <div class="hero__scrim" aria-hidden="true"></div>
  <div class="wrap hero__inner">
    <div class="hero__content">
      <p class="hero__kicker" data-reveal>Artists at Core Films · Gurgaon</p>
      ${heading('Non-fiction, brand films|and end-to-end AI.|*One standard.*', { tag: 'h1', cls: 'h-hero hero__title' })}
      <div class="hero__ctas" data-reveal>
        ${btn('Watch with sound', '', { variant: 'light', icon: 'play', button: true, attrs: `data-video="${reel.id}" data-caption="Showreel · Artists at Core Films" aria-label="Watch the showreel with sound"` })}
        ${btn('Get a quote', QUOTE_HREF, { variant: 'ghost-light' })}
      </div>
    </div>
  </div>
  <div class="wrap hero__foot" data-reveal>
    <button class="hero__now" type="button" data-hero-now data-video="${items[0].id}" data-caption="${esc(items[0].caption)}" aria-label="Play ${esc(items[0].title)}">
      <span class="hero__now-icon">${ICONS.play}</span>
      <span class="hero__now-t" data-hero-title>${esc(items[0].title)}</span>
      <span class="hero__now-meta" data-hero-meta>${esc(items[0].meta)}</span>
    </button>
    <div class="hero__dots" role="tablist" aria-label="Featured films">${items.map(dot).join('')}</div>
  </div>
</section>`;
}

/* ---------- Film card: big 16:9 still, title, client, format, year ---------- */
export function filmCard(f, { sizes = '(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 31vw', tag = 'h3', cls = '', group = '' } = {}) {
  return `<article class="fcard${cls ? ' ' + cls : ''}" data-cats="${f.cats.join(' ')}"${group ? ` data-group="${group}"` : ''} data-reveal>
  <a class="fcard__media" href="${filmHref(f)}" ${playAttrs(f)} aria-label="Play ${esc(f.title)}, ${esc(f.client)}">
    ${img(f.img, { alt: `Cover of ${f.title}`, sizes, pos: f.pos || '' })}
    <span class="fcard__play" aria-hidden="true">${ICONS.play}</span>
    ${f.duration ? `<span class="fcard__dur">${f.duration}</span>` : ''}
  </a>
  <div class="fcard__body">
    <${tag} class="fcard__title"><a href="${filmHref(f)}">${esc(f.title)}</a></${tag}>
    <p class="fcard__meta"><span>${esc(f.client)}</span>${[f.format, f.year].filter(Boolean).map((m) => `<span>${esc(m)}</span>`).join('')}</p>
  </div>
</article>`;
}

/* ---------- Home: four tiles ---------- */
export function homeTiles() {
  const tile = (t, i) => `<li class="tile" data-reveal>
    <a class="tile__link" href="${t.href}">
      <div class="tile__media">${img(t.img, { alt: t.alt, sizes: '(max-width: 700px) 92vw, 46vw', pos: t.pos || '' })}</div>
      <div class="tile__body">
        <span class="tile__n">0${i + 1}</span>
        <h2 class="tile__title">${t.title}</h2>
        <p class="tile__line">${t.line}</p>
      </div>
      <span class="tile__arrow" aria-hidden="true">${ICONS.arrowUp}</span>
    </a>
  </li>`;
  return `<section class="tiles section" aria-label="Explore">
  <div class="wrap"><ul class="tiles__grid">${HOME_TILES.map(tile).join('')}</ul></div>
</section>`;
}

/* ---------- Home: the six latest films ---------- */
export function latestFilms() {
  const films = LATEST.map(filmBySlug);
  return `<section class="latest section section--line" aria-labelledby="latest-h">
  <div class="wrap">
    <div class="sec-head">
      ${heading('Latest films', { id: 'latest-h' })}
      <a class="text-link" href="/our-work/" data-reveal>All our work ${ICONS.arrowUp}</a>
    </div>
    <div class="strip" data-strip>${films.map((f) => filmCard(f, { sizes: '(max-width: 700px) 82vw, (max-width: 1100px) 46vw, 31vw' })).join('')}</div>
  </div>
</section>`;
}

/* ---------- Client logos ---------- */
export const logoItem = ([file, name]) => `<li>${img(file, { alt: name })}</li>`;

export function logoBand() {
  const list = LOGO_BAND.map(logoItem).join('');
  return `<section class="band section--line" aria-labelledby="band-h">
  <div class="wrap band__head">
    <h2 class="band__h" id="band-h">Clients</h2>
    <a class="text-link" href="/clients/">All clients ${ICONS.arrowUp}</a>
  </div>
  <div class="band__track" data-band>
    <ul class="band__list">${list}</ul>
    <ul class="band__list" aria-hidden="true">${list}</ul>
  </div>
</section>`;
}

/* ---------- Get a quote ---------- */
export function quoteBand({ title = 'Have a story|*to tell?*', sub = 'Tell us what you are making. We reply within one working day.' } = {}) {
  return `<section class="quote section" aria-labelledby="quote-h">
  <div class="wrap quote__inner">
    ${heading(title, { id: 'quote-h', cls: 'h1 quote__title' })}
    <div class="quote__side" data-reveal>
      <p class="quote__sub">${sub}</p>
      <div class="quote__actions">
        ${btn('Get a quote', QUOTE_HREF, { variant: 'accent' })}
        ${btn('WhatsApp us', SITE.whatsapp, { variant: 'outline', icon: 'whatsapp', attrs: 'target="_blank" rel="noopener"' })}
      </div>
    </div>
  </div>
</section>`;
}

/* ---------- Inner page head (white, large heading, little body text) ---------- */
export function pageHead({ crumb, kicker = '', title, lead = '', id = '' }) {
  return `<section class="phead"${id ? ` id="${id}"` : ''}>
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb" data-reveal><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">${crumb}</span></nav>
    ${kicker ? eyebrow(kicker) : ''}
    ${heading(title, { tag: 'h1', cls: 'h1 phead__title' })}
    ${lead ? `<p class="lead phead__lead" data-reveal>${lead}</p>` : ''}
  </div>
</section>`;
}

/* ---------- FAQ ---------- */
export function faq(items = FAQS) {
  return `<section class="faq section section--line" aria-labelledby="faq-h">
  <div class="wrap faq__grid">
    <div class="faq__intro">${heading('Questions', { id: 'faq-h' })}</div>
    <div class="faq__list">${items
      .map(
        (f) => `<details class="faq__item" data-faq data-reveal>
        <summary><span class="faq__q">${f.q}</span><span class="faq__icon" aria-hidden="true">${ICONS.plus}</span></summary>
        <div class="faq__a"><p>${f.a}</p></div>
      </details>`,
      )
      .join('')}</div>
  </div>
</section>`;
}

export { ytHref };
