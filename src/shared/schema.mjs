/**
 * Every editable field on the site, grouped by page. The admin panel builds its forms from this and the server
 * validates against it, so a field exists in both places or in neither.
 *
 * Field types: text, area, heading, rich, link, email, tel, date, youtube, number, toggle, select, checks,
 * image, focus, key (made from another field), list (of: fields, or a single scalar field), refs (ordered picks).
 */
const f = (type) => (key, label, opts = {}) => ({ type, key, label, ...opts });
const text = f('text');
const area = f('area');
const heading = f('heading');
const rich = f('rich');
const link = f('link');
const email = f('email');
const image = f('image');
const list = f('list');
const required = { required: true };

const HEADING_HINT = 'Each line here is a line on the site. Put *stars* around words to show them in italics.';
const RICH_HINT = 'To add a link, write [words](/our-work/).';
const ALT_HINT = 'Describe the picture in a few words, for Google and for blind visitors.';

const title = (key = 'title', label = 'Heading') => heading(key, label, { ...required, hint: HEADING_HINT });
const pageSection = (page) => ({ path: `${page}.head`, label: 'Page heading', fields: [
  text('crumb', 'Name in the small trail above the heading', required), title(), rich('lead', 'Text under the heading', { hint: RICH_HINT }),
] });
const seo = (page) => ({ path: `${page}.seo`, label: 'Google and link previews', fields: [
  text('title', 'Page title in Google', { ...required, max: 120 }), area('desc', 'Description in Google', { ...required, max: 320 }),
] });

const filmOptions = (c) => c.films.map((x) => ({ value: x.slug, label: x.title || 'Untitled film' }));
const logoOptions = (c) => c.clients.groups.flatMap((g) => g.logos).filter((l) => l.img).map((l) => ({ value: l.img, label: l.name, img: l.img }));
const pick = (items) => () => items.map((x) => ({ value: x, label: x }));

const photo = { one: 'photo', title: (p) => p.alt, thumb: 'img' };
const FILM_FIELDS = [
  text('title', 'Title', required),
  { type: 'key', key: 'slug', label: 'Page address', from: 'title', prefix: '/our-work/' },
  { type: 'youtube', key: 'id', label: 'YouTube link', required: true, hint: 'Paste the link from YouTube.' },
  image('img', 'Cover image', { ...required, kind: 'cover', hint: 'Best size: 1920 x 1080.' }),
  { type: 'focus', key: 'pos', label: 'Part of the cover to keep in view', img: 'img' },
  text('client', 'Client', required),
  area('story', 'Story', required),
  text('format', 'Format', { ...required, hint: 'For example Documentary, Brand film or Ad film.' }),
  text('role', 'Our role'),
  text('duration', 'Length', { pattern: '^(\\d{1,2}:)?\\d{1,3}:[0-5]\\d$', patternHint: 'Write the length as minutes:seconds, for example 1:54.' }),
  { type: 'number', key: 'year', label: 'Year', min: 1990, max: 2100, required: true },
  text('place', 'Location'),
  { type: 'select', key: 'group', label: 'Section on Our Work', required: true, options: (c) => c.work.groups.map((g) => ({ value: g.key, label: g.title })) },
  { type: 'checks', key: 'cats', label: 'Show under these filters', options: (c) => c.work.filters.map((g) => ({ value: g.key, label: g.label })) },
  { type: 'date', key: 'uploaded', label: 'Date uploaded to YouTube', required: true, hint: 'Google uses this for video results.' },
  { type: 'number', key: 'start', label: 'Start the film at (seconds)', min: 0, max: 36000, hint: 'Leave empty to start at the beginning.' },
];

export const PAGES = [
  {
    id: 'home', label: 'Home', url: '/', sections: [
      { path: 'home.hero', label: 'Opening film and headline', fields: [
        text('kicker', 'Small line above the headline'), title('title', 'Headline'),
        text('button', 'Showreel button text', required),
        { type: 'youtube', key: 'showreel', label: 'Showreel (opens with sound)', hint: 'Leave empty to remove the button.' },
        { type: 'youtube', key: 'background', label: 'Silent background film', hint: 'Optional. Use a cut with no words in it. It plays before the pictures below.' },
        image('poster', 'Picture shown while the background film loads', { ...required, kind: 'cover' }),
        list('stills', 'Pictures behind the headline', { one: 'picture', max: 10, thumb: 'img', title: (s, c) => c.films.find((x) => x.slug === s.slug)?.title, fields: [
          image('img', 'Picture', { ...required, kind: 'cover', hint: 'Choose a frame with no words in it.' }),
          { type: 'focus', key: 'pos', label: 'Part to keep in view', img: 'img' },
          { type: 'select', key: 'slug', label: 'Film it belongs to', required: true, options: filmOptions },
        ] }),
      ] },
      { path: 'home.tiles', label: 'Four large tiles', hideable: true, fields: [
        list('items', 'Tiles', { one: 'tile', max: 8, thumb: 'img', title: (t) => t.title, fields: [
          text('title', 'Title', required), area('line', 'Text'), link('href', 'Opens', required),
          image('img', 'Picture', { ...required, kind: 'cover' }), { type: 'focus', key: 'pos', label: 'Part to keep in view', img: 'img' }, text('alt', 'Picture description', { hint: ALT_HINT }),
        ] }),
      ] },
      { path: 'home.latest', label: 'Latest films', hideable: true, fields: [title(), { type: 'refs', key: 'films', label: 'Films to show', one: 'film', max: 12, options: filmOptions }] },
      { path: 'home.band', label: 'Moving client logos', hideable: true, fields: [text('title', 'Heading', required), { type: 'refs', key: 'logos', label: 'Logos to show', one: 'logo', max: 60, options: logoOptions, hint: 'Add new logos on the Clients page first.' }] },
      { path: 'quote', label: 'Get a quote band', shared: 'Shown on Home, Our Work, Clients, About Us and every film page.', hideable: true, fields: [title(), area('sub', 'Text')] },
      seo('home'),
    ],
  },
  {
    id: 'work', label: 'Our Work', url: '/our-work/', sections: [
      pageSection('work'),
      { path: 'work', label: 'Filters and sections', fields: [
        text('all', 'Name of the “All” filter', required),
        list('filters', 'Filters', { one: 'filter', max: 10, title: (x) => x.label, fields: [text('label', 'Name', required), { type: 'key', key: 'key', from: 'label', silent: true }] }),
        list('groups', 'Sections, in order', { one: 'section', min: 1, max: 12, title: (x) => x.title, fields: [text('title', 'Name', required), { type: 'key', key: 'key', from: 'title', silent: true }] }),
      ] },
      { path: 'work.ai', label: 'AI Studio panel', hideable: true, fields: [
        text('eyebrow', 'Small label'), title(),
        text('makeTitle', 'First column heading'), list('make', 'First column', { one: 'line', max: 12, of: text('', 'Line', required) }),
        text('stepsTitle', 'Second column heading'), list('steps', 'Second column', { one: 'step', max: 12, of: text('', 'Step', required) }),
      ] },
      seo('work'),
    ],
  },
  {
    id: 'films', label: 'Films', url: '/our-work/', sections: [
      { path: '', label: 'Films', bare: true, fields: [
        list('films', 'Films', { one: 'film', min: 1, max: 200, search: true, thumb: 'img', title: (x) => x.title, note: (x) => [x.client, x.year].filter(Boolean).join(' · '), fields: FILM_FIELDS }),
      ] },
    ],
  },
  {
    id: 'clients', label: 'Clients', url: '/clients/', sections: [
      pageSection('clients'),
      { path: 'clients', label: 'Client logos', fields: [
        list('groups', 'Groups', { one: 'group', max: 12, title: (g) => g.title, note: (g) => `${g.logos.length} logos`, fields: [
          text('title', 'Group name', required),
          list('logos', 'Logos', { one: 'logo', max: 80, grid: true, thumb: 'img', title: (l) => l.name, fields: [
            image('img', 'Logo', { ...required, kind: 'logo', hint: 'PNG with a clear background works best. It is turned black to match the others.' }), text('name', 'Client name', required),
          ] }),
        ] }),
      ] },
      seo('clients'),
    ],
  },
  {
    id: 'about', label: 'About Us', url: '/about-us/', sections: [
      pageSection('about'),
      { path: 'about.intro', label: 'Who we are', hideable: true, fields: [rich('body', 'Text', { ...required, hint: RICH_HINT }), image('img', 'Picture', { kind: 'photo' }), text('alt', 'Picture description', { hint: ALT_HINT })] },
      { path: 'about.founders', label: 'Founders', hideable: true, fields: [
        title(),
        list('items', 'People', { one: 'person', max: 12, thumb: 'photo', title: (p) => p.name, fields: [
          text('name', 'Name', required), text('role', 'Role'), image('photo', 'Portrait', { kind: 'photo', hint: 'Optional.' }), rich('bio', 'Bio'), email('email', 'Email'),
        ] }),
        rich('together', 'Text under the founders'),
      ] },
      { path: 'about.team', label: 'The team', hideable: true, fields: [title(), rich('aside', 'Text beside the heading'),
        list('photos', 'Photos', { ...photo, max: 24, fields: [image('img', 'Photo', { ...required, kind: 'photo' }), text('alt', 'Description', { hint: ALT_HINT })] })] },
      { path: 'about.bts', label: 'Behind the scenes', hideable: true, fields: [title(), rich('aside', 'Text beside the heading'),
        list('photos', 'Photos', { ...photo, max: 60, grid: true, hint: 'Photos 1 and 8 show as large tiles, 5 and 12 as wide ones.', fields: [image('img', 'Photo', { ...required, kind: 'photo' }), text('alt', 'Description', { hint: ALT_HINT })] })] },
      seo('about'),
    ],
  },
  {
    id: 'contact', label: 'Contact', url: '/contact-us/', sections: [
      pageSection('contact'),
      { path: 'contact.form', label: 'Enquiry form', fields: [
        text('name', 'Name field', required), text('company', 'Company field', required), text('email', 'Email field', required), text('phone', 'Phone field', required),
        text('making', 'Question', required), list('makingOptions', 'Answers', { one: 'answer', min: 1, max: 10, of: text('', 'Answer', required) }),
        text('timeline', 'Timeline field', required), text('timelinePlaceholder', 'Timeline hint'), list('timelines', 'Timeline choices', { one: 'choice', max: 12, of: text('', 'Choice', required) }),
        text('message', 'Message field', required), text('messagePlaceholder', 'Message hint'),
        text('button', 'Button text', required), text('note', 'Note beside the button'), area('success', 'Thank-you message', { hint: 'Shown after “Thank you, (name).”' }),
      ] },
      { path: 'contact.map', label: 'Map', hideable: true, fields: [], note: 'The map uses the address in Contact details.' },
      { path: 'contact.faq', label: 'Questions and answers', hideable: true, fields: [title(), list('items', 'Questions', { one: 'question', max: 40, title: (q) => q.q, fields: [text('q', 'Question', required), rich('a', 'Answer', { ...required, hint: RICH_HINT })] })] },
      seo('contact'),
    ],
  },
  {
    id: 'details', label: 'Contact details', url: '/contact-us/', preview: 'contact', sections: [
      { path: 'settings', label: 'Phone and email', shared: 'Shown in the menu, the footer and on Contact.', fields: [
        list('phones', 'Phone numbers', { one: 'number', max: 5, of: { type: 'tel', key: '', label: 'Number', required: true } }),
        list('emails', 'Email addresses', { one: 'address', max: 5, of: email('', 'Email', required) }),
      ] },
      { path: 'settings.whatsapp', label: 'WhatsApp', fields: [{ type: 'tel', key: 'number', label: 'Number', required: true, hint: 'With the country code, for example +91.' }, area('message', 'Message it starts with')] },
      { path: 'settings.address', label: 'Address and map', fields: [
        text('line', 'Address', required), text('city', 'City', required), text('region', 'State', required), text('postcode', 'PIN code', required),
        text('mapQuery', 'What to search for on the map', required),
      ] },
      { path: 'settings', label: 'Social links', fields: [list('social', 'Links', { one: 'link', max: 6, title: (s) => s.label, fields: [
        { type: 'select', key: 'label', label: 'Site', required: true, options: pick(['LinkedIn', 'Facebook', 'Instagram', 'YouTube']) }, link('href', 'Link', { ...required, external: true }),
      ] })] },
      { path: 'settings.enquiry', label: 'Where enquiries go', shared: 'FormSubmit emails a new address an activation link. Enquiries arrive only after someone clicks it.', fields: [email('to', 'Send enquiries to', required), email('cc', 'Send a copy to')] },
    ],
  },
  {
    id: 'site', label: 'Logo, menu and footer', url: '/', preview: 'home', sections: [
      { path: 'settings', label: 'Logo and name', fields: [
        image('logo', 'Logo', { ...required, kind: 'brand', hint: 'PNG with a clear background. White and black versions are made for you.' }),
        image('icon', 'Browser tab icon', { ...required, kind: 'icon', hint: 'Square, at least 180 x 180.' }),
        image('shareImage', 'Picture for shared links', { ...required, kind: 'share', hint: 'Shown when someone shares the site on WhatsApp or LinkedIn. Best size: 1200 x 630.' }),
        text('name', 'Company name', required), text('short', 'Short name', required), area('description', 'About the company, for Google', required),
      ] },
      { path: '', label: 'Menu', fields: [list('nav', 'Menu links', { one: 'link', min: 1, max: 8, title: (n) => n.label, fields: [text('label', 'Name', required), link('href', 'Opens', required)] })] },
      { path: 'settings', label: 'Footer', fields: [text('tagline', 'Line under the logo'), text('copyright', 'Copyright line', required)] },
      { path: 'settings.labels', label: 'Buttons and small labels', fields: [
        ['quote', 'Main button'], ['whatsapp', 'WhatsApp button'], ['allWork', 'Link to all films'], ['allClients', 'Link to all clients'],
        ['studio', 'Address heading'], ['call', 'Phone heading'], ['email', 'Email heading'], ['follow', 'Social heading'], ['openMap', 'Map link'], ['top', 'Back to top link'],
        ['playFilm', 'Play button on film pages'], ['moreFilms', 'Heading above related films'], ['watchYoutube', 'YouTube link on film pages'], ['notPlaying', 'YouTube link under the player'],
        ['factClient', 'Film page: client'], ['factRole', 'Film page: our role'], ['factFormat', 'Film page: format'], ['factLength', 'Film page: length'], ['factYear', 'Film page: year'], ['factPlace', 'Film page: location'],
      ].map(([key, label]) => text(key, label, required)) },
    ],
  },
  { id: 'notFound', label: 'Page not found', url: '/404', sections: [pageSection('notFound'), seo('notFound')] },
];

export const joinPath = (...parts) => parts.filter((p) => p !== '' && p !== undefined).join('.');
const HIDDEN = { type: 'toggle', key: 'hidden', label: 'Hidden' };
export const sectionFields = (section) => (section.hideable ? [HIDDEN, ...section.fields] : section.fields);

/** An empty item for a list's "Add" button. */
export function blankItem(field, content) {
  if (field.of) return '';
  return Object.fromEntries(field.fields.map((x) => [x.key, blankValue(x, content)]));
}
function blankValue(x, content) {
  if (x.type === 'list' || x.type === 'refs' || x.type === 'checks') return [];
  if (x.type === 'toggle') return false;
  if (x.type === 'key') return `new-${Math.random().toString(36).slice(2, 8)}`;
  if (x.type === 'date') return new Date().toISOString().slice(0, 10);
  if (x.type === 'number' && x.key === 'year') return new Date().getFullYear();
  if (x.type === 'select') return x.options(content)[0]?.value ?? '';
  return '';
}
