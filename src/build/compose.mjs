/** Which sections make up each page, in order. The build, the admin preview and the publish check all use this. */
import { C } from './site-data.mjs';
import { header, footer, globals, head } from './layout.mjs';
import { homeHero, homeTiles, latestFilms, logoBand, quoteBand, pageHead, faq } from './sections.mjs';
import { workGrid, clientWall, aboutIntro, founders, team, btsGrid, contactBlock, filmPage, filmHead } from './pages.mjs';

const PAGES = {
  home: { path: '/', main: [homeHero, homeTiles, latestFilms, logoBand, quoteBand], overMedia: true },
  work: { path: '/our-work/', main: [() => pageHead('work'), workGrid, quoteBand] },
  clients: { path: '/clients/', main: [() => pageHead('clients'), clientWall, quoteBand] },
  about: { path: '/about-us/', main: [() => pageHead('about'), aboutIntro, founders, team, btsGrid, quoteBand] },
  contact: { path: '/contact-us/', main: [() => pageHead('contact'), contactBlock, faq], faq: true },
  notFound: { path: '/404', current: '', main: [() => pageHead('notFound')], noindex: true },
};
export const PAGE_IDS = Object.keys(PAGES);

/** The home header is transparent over the film; without slides there is no film to sit on. */
const opensOnFilm = (page) => Boolean(page.overMedia && (C.home.hero.background || C.home.hero.stills.length));

const shell = (headerArgs, sections) =>
  [header(headerArgs), '<main id="main">', ...sections.filter(Boolean), '</main>', footer(), globals()].join('\n');

export function pageHtmlHead({ page }) {
  const p = PAGES[page];
  return head({ ...C[page].seo, path: p.path, faq: Boolean(p.faq) && !C.contact.faq.hidden, noindex: Boolean(p.noindex) });
}

export function pageBody({ page }) {
  const p = PAGES[page];
  return shell({ current: p.current ?? p.path, overMedia: opensOnFilm(p) }, p.main.map((section) => section()));
}

export const filmBody = ({ slug }) => shell({ current: '/our-work/' }, [filmPage({ slug })]);

export { filmHead };
