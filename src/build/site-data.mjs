/**
 * The site's content, ready for the templates. All copy and image choices live in src/data/content.json, which the
 * admin panel edits. Call applyContent() before rendering: the exports below are live bindings that it refreshes.
 * This file has no Node imports, because the admin panel runs the same templates in the browser for its preview.
 */
import { slugify } from '../shared/content-utils.mjs';

export const SITE_URL = 'https://artistsatcore.com';
export const QUOTE_HREF = '/contact-us/#enquire';

/** Raw content, same shape as content.json. */
export let C = null;
export let MEDIA = {};
/** Contact details with the links worked out from what the editor typed. */
export let SITE = null;
export let FILMS = [];
export let isPreview = false;

const digits = (s) => String(s).replace(/\D/g, '');
const mapsUrl = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const mapsEmbed = (q) => `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=m&z=15&ie=UTF8&output=embed`;

function siteFrom(s) {
  const a = s.address;
  return {
    ...s,
    url: SITE_URL,
    address: { ...a, full: `${a.line}, ${a.city} ${a.postcode}`, map: mapsUrl(a.mapQuery), embed: mapsEmbed(a.mapQuery) },
    phones: s.phones.map((label) => ({ label, href: `tel:${label.trim().startsWith('+') ? '+' : ''}${digits(label)}` })),
    whatsappHref: `https://wa.me/${digits(s.whatsapp.number)}?text=${encodeURIComponent(s.whatsapp.message)}`,
  };
}

/**
 * @param {object} content parsed content.json
 * @param {object} media parsed media.json
 * @param {{preview?: boolean}} opts preview: mark editable elements and tolerate unfinished items
 */
export function applyContent(content, media, { preview = false } = {}) {
  C = content;
  MEDIA = media;
  isPreview = preview;
  SITE = siteFrom(content.settings);
  FILMS = content.films.map((f, index) => ({ ...f, index }));
}

export const filmBySlug = (slug) => FILMS.find((f) => f.slug === slug);

/** Logos on the Clients page, by image id. The home logo band picks from these. */
export const clientLogos = () => C.clients.groups.flatMap((g) => g.logos);

/** Radio values of the enquiry form: "Non-fiction" -> "non-fiction". */
export const makingOptions = () => C.contact.form.makingOptions.map((label) => ({ label, value: slugify(label) }));
