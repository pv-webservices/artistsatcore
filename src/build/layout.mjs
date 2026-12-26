/** Site chrome: <head>, header + drawer, footer, floating WhatsApp and global overlays. */
import { C, MEDIA, SITE, QUOTE_HREF } from './site-data.mjs';
import { esc, ed, jsonLd, shareImage, ICONS, btn, socialIcon, pad } from './ui.mjs';

const FONTS = 'https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Work+Sans:wght@400;500;600&display=swap';

function localBusinessLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: SITE.name,
    url: SITE.url,
    image: SITE.url + shareImage(SITE.shareImage),
    logo: SITE.url + MEDIA[SITE.logo].png,
    description: SITE.description,
    telephone: SITE.phones[0]?.label,
    email: SITE.emails[0],
    founder: C.about.founders.items.map((f) => ({ '@type': 'Person', name: f.name })),
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE.address.line,
      addressLocality: SITE.address.city,
      addressRegion: SITE.address.region,
      postalCode: SITE.address.postcode,
      addressCountry: 'IN',
    },
    areaServed: ['Gurgaon', 'Delhi NCR', 'India'],
    sameAs: SITE.social.map((s) => s.href),
  };
}

function faqLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function head({ title, desc, path = '/', faq = false, noindex = false, image = shareImage(SITE.shareImage), ld = null }) {
  const url = SITE.url + path;
  const icon = MEDIA[SITE.icon];
  const graph = [localBusinessLd()];
  if (faq) graph.push(faqLd(C.contact.faq.items));
  if (ld) graph.push(ld);
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#faf8f5">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image.startsWith('http') ? image : SITE.url + image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="${icon.small}">
<link rel="apple-touch-icon" href="${icon.large}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://i.ytimg.com">
<link rel="stylesheet" href="${FONTS}">
<style>html{background:#faf8f5;color:#111;color-scheme:light}body{margin:0;background:#faf8f5}svg:not([width]){width:1em;height:1em}</style>
<link rel="stylesheet" href="/src/styles/main.css">
<script>document.documentElement.classList.add('js');setTimeout(function(){var h=document.documentElement;if(!h.classList.contains('is-ready'))h.classList.add('no-anim','is-ready')},4000);</script>
<script type="application/ld+json">${jsonLd(graph.length === 1 ? graph[0] : graph)}</script>`;
}

const homeLabel = () => `${esc(SITE.name)}, home`;
const logoImg = (kind, attrs) => {
  const m = MEDIA[SITE.logo];
  return `<img${kind === 'plain' ? '' : ` class="logo__${kind}"`} src="${kind === 'light' ? m.light : m.ink}" width="${m.w}" height="${m.h}" ${attrs}>`;
};
/** The mark: white over film, ink everywhere else. */
const logo = (cls = '') =>
  `<a href="/" class="logo ${cls}" aria-label="${homeLabel()}"${ed('settings.logo')}>${logoImg('ink', `alt="${esc(SITE.name)}"`)}${logoImg('light', 'alt="" aria-hidden="true"')}</a>`;

const isCurrent = (href, current) => (href === '/' ? current === '/' : current.startsWith(href));

/** @param {{current?: string, overMedia?: boolean}} opts overMedia: the page opens on full-bleed film (home). */
export function header({ current = '/', overMedia = false } = {}) {
  const aria = (href) => (isCurrent(href, current) ? ' aria-current="page"' : '');
  const L = SITE.labels;
  const desktop = C.nav.map((n, i) => `<li><a class="nav__link" href="${esc(n.href)}"${aria(n.href)}${ed(`nav.${i}`)}>${esc(n.label)}</a></li>`).join('');
  const mobile = C.nav.map(
    (n, i) => `<li><a class="drawer__link" href="${esc(n.href)}"${aria(n.href)}><span class="drawer__num">${pad(i + 1)}</span>${esc(n.label)}</a></li>`,
  ).join('');

  return `<a class="skip" href="#main">Skip to content</a>
<header class="site-header${overMedia ? ' site-header--over' : ''}" data-header>
  <div class="site-header__inner">
    ${logo('site-header__logo')}
    <nav class="nav" aria-label="Main">
      <ul class="nav__list">${desktop}</ul>
    </nav>
    <div class="site-header__actions">
      ${btn(L.quote, QUOTE_HREF, { variant: 'accent', icon: '', cls: 'btn--sm site-header__cta' })}
      <button class="burger" type="button" aria-expanded="false" aria-controls="drawer" aria-label="Open menu" data-burger>
        <span class="burger__lines" aria-hidden="true"><span></span><span></span><span></span></span>
      </button>
    </div>
  </div>
</header>
<div class="drawer-scrim" data-drawer-scrim hidden></div>
<aside class="drawer" id="drawer" aria-label="Menu" aria-hidden="true" data-drawer inert>
  <div class="drawer__head">
    ${logo('drawer__logo')}
    <button class="drawer__close" type="button" aria-label="Close menu" data-drawer-close>${ICONS.close}</button>
  </div>
  <nav aria-label="Mobile"><ul class="drawer__list">${mobile}</ul></nav>
  <div class="drawer__foot">
    ${btn(L.quote, QUOTE_HREF, { variant: 'accent', cls: 'btn--block' })}
    ${btn(L.whatsapp, SITE.whatsappHref, { variant: 'outline', icon: 'whatsapp', cls: 'btn--block', attrs: 'target="_blank" rel="noopener"' })}
    <div class="drawer__contact">
      ${SITE.phones.map((p) => `<a href="${p.href}">${ICONS.phone}<span>${esc(p.label)}</span></a>`).join('')}
      ${SITE.emails.map((e) => `<a href="mailto:${esc(e)}">${ICONS.mail}<span>${esc(e)}</span></a>`).join('')}
    </div>
  </div>
</aside>`;
}

export function footer() {
  const L = SITE.labels;
  const navLinks = C.nav.map((n) => `<li><a href="${esc(n.href)}">${esc(n.label)}</a></li>`).join('');
  const col = (title, body) => `<div><h2 class="site-footer__h">${esc(title)}</h2>${body}</div>`;
  const cols = [
    col(L.studio, `<address${ed('settings.address')}><a href="${SITE.address.map}" target="_blank" rel="noopener">${esc(SITE.address.line)},<br>${esc(SITE.address.city)} ${esc(SITE.address.postcode)}</a></address>`),
    SITE.phones.length ? col(L.call, `<ul${ed('settings.phones')}>${SITE.phones.map((p) => `<li><a href="${p.href}">${esc(p.label)}</a></li>`).join('')}</ul>`) : '',
    SITE.emails.length ? col(L.email, `<ul${ed('settings.emails')}>${SITE.emails.map((e) => `<li><a href="mailto:${esc(e)}">${esc(e)}</a></li>`).join('')}</ul>`) : '',
  ].filter(Boolean);
  return `<footer class="site-footer">
  <div class="wrap site-footer__top">
    <div class="site-footer__brand">
      <a href="/" class="site-footer__logo" aria-label="${homeLabel()}"${ed('settings.logo')}>${logoImg('plain', `alt="${esc(SITE.name)}" loading="lazy"`)}</a>
      <p class="site-footer__tag"${ed('settings.tagline')}>${esc(SITE.tagline)}</p>
    </div>
    <div class="site-footer__cols">
      ${cols.join('\n      ')}
    </div>
  </div>
  <div class="wrap site-footer__bar">
    <ul class="site-footer__nav"${ed('nav')}>${navLinks}</ul>
    ${socialLinks()}
  </div>
  <div class="wrap site-footer__legal">
    <p${ed('settings.copyright')}>${esc(SITE.copyright)}</p>
    <a href="#top" class="to-top">${esc(L.top)} ${ICONS.arrowUp}</a>
  </div>
</footer>`;
}

export const socialLinks = () =>
  `<div class="social"${ed('settings.social')}>${SITE.social.map((s) => `<a href="${esc(s.href)}" target="_blank" rel="noopener" aria-label="${esc(s.label)}">${socialIcon(s.label)}</a>`).join('')}</div>`;

export function globals() {
  return `<a class="wa-fab" href="${SITE.whatsappHref}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">${ICONS.whatsapp}</a>
<dialog class="vmodal" data-vmodal aria-label="Film player">
  <button class="vmodal__close" type="button" data-vmodal-close aria-label="Close film">${ICONS.close}</button>
  <div class="vmodal__frame" data-vmodal-frame></div>
  <p class="vmodal__cap" data-vmodal-cap></p>
  <a class="vmodal__link" data-vmodal-link href="https://www.youtube.com/" target="_blank" rel="noopener">${esc(SITE.labels.notPlaying)} ${ICONS.arrowUp}</a>
</dialog>
<dialog class="lightbox" data-lightbox aria-label="Photo viewer">
  <button class="lightbox__close" type="button" data-lb-close aria-label="Close">${ICONS.close}</button>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Previous photo">${ICONS.arrow}</button>
  <figure class="lightbox__fig"><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Next photo">${ICONS.arrow}</button>
  <p class="lightbox__count" data-lb-count></p>
</dialog>`;
}
