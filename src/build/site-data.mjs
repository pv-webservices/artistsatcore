/**
 * All business content for the site. Copy follows the client's redesign brief (Dec 2026).
 * Film titles, durations and links come from the brief and the films' own YouTube pages.
 * Fields marked TODO are waiting on the client (see README → "Waiting on the client").
 */
export const SITE = {
  name: 'Artists at Core Films',
  short: 'Artists at Core',
  url: 'https://artistsatcore.com',
  tagline: 'Non-fiction, brand films and end-to-end AI. One standard.',
  address: {
    line: 'B-503, Wembley Estate, Sector 49',
    city: 'Gurgaon',
    region: 'Haryana',
    postcode: '122018',
    full: 'B-503, Wembley Estate, Sector 49, Gurgaon 122018',
    map: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Wembley Estate, Sector 49, Gurgaon 122018'),
    embed: 'https://maps.google.com/maps?q=' + encodeURIComponent('Wembley Estate, Sector 49, Gurugram, Haryana 122018') + '&t=m&z=15&ie=UTF8&output=embed',
  },
  phones: [
    { label: '+91 98107 36701', href: 'tel:+919810736701' },
    { label: '+91 95600 54772', href: 'tel:+919560054772' },
  ],
  emails: ['dheeraj@artistsatcore.com', 'richa@artistsatcore.com'],
  whatsapp: 'https://wa.me/919810736701?text=' + encodeURIComponent('Hi Artists at Core, I have a story to tell.'),
  social: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/13697874/' },
    { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=100064005909036' },
    { label: 'Instagram', href: 'https://www.instagram.com/artistsatcore' },
  ],
  /** The 60-second showreel that autoplays in the home hero. */
  showreel: { id: 'hKTf4vDOjnE', title: 'Showreel', poster: 'yt/hKTf4vDOjnE.jpg' },
};

/** The brief: five links plus a Get a quote button. */
export const NAV = [
  { label: 'Home', href: '/' },
  { label: 'Our Work', href: '/our-work/' },
  { label: 'Clients', href: '/clients/' },
  { label: 'About Us', href: '/about-us/' },
  { label: 'Contact', href: '/contact-us/' },
];
export const QUOTE_HREF = '/contact-us/#enquire';

/* ---------- Films ---------- */
export const WORK_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'ai', label: 'AI' },
  { key: 'nonfiction', label: 'Non-fiction' },
  { key: 'brand', label: 'Brand Films' },
  { key: 'gov', label: 'Government and Institutional' },
];

/** Display order on Our Work: AI first, then non-fiction, then brand films, then the archive. */
export const WORK_GROUPS = [
  { key: 'ai', title: 'AI' },
  { key: 'nonfiction', title: 'Non-fiction' },
  { key: 'brand', title: 'Brand films' },
  { key: 'archive', title: 'Archive' },
];

const AI_CLIENT = 'Artists at Core AI Studio'; // TODO(client): one line per AI film, client and brief
const AI_ROLE = 'Script, look development, generation, edit, sound and grade';

/**
 * group: where the film sits in the Our Work order. cats: which filters show it.
 * img: still from public/ (yt/<id>.jpg are HD frames taken from the film's YouTube upload).
 * year: null where the client has not confirmed it yet.
 */
export const FILMS = [
  /* AI — showreel first, then the short film, the song and the promo */
  { slug: 'ai-showreel', id: 'iPdPGvGT3S8', title: 'AI Showreel', client: AI_CLIENT, format: 'Showreel', duration: '1:54', year: 2026, group: 'ai', cats: ['ai'], img: 'yt/iPdPGvGT3S8.jpg',
    story: 'Ad films, brand films and campaigns, made end to end with AI.', role: AI_ROLE },
  { slug: 'ai-short-film', id: 'xaNYbCmdhHA', title: 'AI Short Film', client: AI_CLIENT, format: 'Short film', duration: '1:53', year: 2026, group: 'ai', cats: ['ai'], img: 'yt/xaNYbCmdhHA.jpg',
    story: 'A short film made end to end with AI, directed by people who know story.', role: AI_ROLE },
  { slug: 'ai-song', id: 'rQAXccuL54E', title: 'AI Song', client: AI_CLIENT, format: 'Music video', duration: '0:50', year: 2026, group: 'ai', cats: ['ai'], img: 'yt/rQAXccuL54E.jpg',
    story: 'A music video made end to end with AI.', role: AI_ROLE },
  { slug: 'ai-promo', id: 'jZmoNtU7DnA', title: 'AI Promo', client: AI_CLIENT, format: 'Promo', duration: '0:40', year: 2026, group: 'ai', cats: ['ai'], img: 'yt/jZmoNtU7DnA.jpg',
    story: 'A 40-second promo made end to end with AI.', role: AI_ROLE },

  /* Non-fiction */
  { slug: 'sheetal-devi', id: 'OMskj5vWGdw', title: 'Sheetal Devi', client: 'Hyundai', format: 'Documentary', duration: '19:15', year: 2024, group: 'nonfiction', cats: ['nonfiction'], img: 'yt/OMskj5vWGdw.jpg',
    story: 'The story of Sheetal Devi, the para-archer who draws the bow with her feet.', role: 'Production' },
  { slug: 'yogesh-kathuniya', id: 'PmdEATRDIuM', title: 'Flight of Faith: Yogesh Kathuniya', client: 'Hyundai', format: 'Documentary', duration: '22:36', year: 2024, group: 'nonfiction', cats: ['nonfiction'], img: 'yt/PmdEATRDIuM.jpg',
    story: 'The journey of Paralympic discus thrower Yogesh Kathuniya.', role: 'Production' },
  { slug: 'beyond-the-call-of-duty', id: 'UydFmYCLmxE', title: 'Beyond the Call of Duty', client: 'Indian Peacekeepers at the UN', format: 'Documentary', duration: '30:27', year: 2020, group: 'nonfiction', cats: ['nonfiction', 'gov'], img: 'Beyond-the-Call-of-Duty.png', pos: '50% 30%',
    story: 'The story of Indian peacekeepers serving with the United Nations.', role: 'Production' },
  { slug: 'the-strongest-link', id: 'quzpjhlsvIU', title: 'The Strongest Link: Women Warriors of Chandmari', client: 'CNN-News18', format: 'Documentary', year: 2021, group: 'nonfiction', cats: ['nonfiction'], img: 'The-Strongest-Link.png',
    story: 'The women warriors of Chandmari, for CNN-News18.', role: 'Production' },

  /* Brand films */
  { slug: 'walmart-foundation-fpos', id: 'oJ2DzrsQs6o', title: 'Cultivating a Culture of Prosperity through FPOs', client: 'Walmart Foundation × S M Sehgal Foundation', format: 'Brand film', duration: '5:33', year: 2025, place: 'Kolar', group: 'brand', cats: ['brand', 'gov'], img: 'yt/oJ2DzrsQs6o.jpg',
    story: 'How farmer producer organisations are building prosperity in Kolar.', role: 'Production' },
  { slug: 'amfi-ek-hero-mujhme-bhi', id: '1yH44MmODho', title: 'Ek Hero Mujhme Bhi', client: 'AMFI · Network18', format: 'Brand film', duration: '1:30', year: null, group: 'brand', cats: ['brand'], img: 'yt/1yH44MmODho.jpg',
    story: 'Mutual Funds Sahi Hai: Nivesh ka Sahi Kadam, for AMFI and Network18.', role: 'Production' },
  { slug: 'amfi-hardesh-chawla', id: 'jQ05W0gJoxw', title: 'Hardesh Chawla', client: 'AMFI · CNBC-TV18', format: 'Brand film', duration: '1:00', year: null, group: 'brand', cats: ['brand'], img: 'yt/jQ05W0gJoxw.jpg',
    story: 'Hardesh Chawla for Mutual Funds Sahi Hai: Nivesh ka Sahi Kadam, on CNBC-TV18.', role: 'Production' },
  { slug: 'samarth-by-hyundai-geeta-rao', id: '8JsYj3YoxXg', title: 'Samarth by Hyundai with Geeta Rao', client: 'Hyundai · NDTV Profit', format: 'Brand film', duration: '1:36', year: null, group: 'brand', cats: ['brand'], img: 'yt/8JsYj3YoxXg.jpg',
    story: 'Samarth by Hyundai with Geeta Rao, on NDTV Profit.', role: 'Production' },
  { slug: 'samarth-heroes-sumarty', id: '5j7zN_EsIaY', title: 'Samarth Heroes: Sumarty', client: 'Hyundai', format: 'Brand film', duration: '1:31', year: null, group: 'brand', cats: ['brand'], img: 'yt/5j7zN_EsIaY.jpg',
    story: 'Rising above and breaking barriers with Sumarty.', role: 'Production' },
  { slug: 'samsung-solve-for-tomorrow', id: 'TpnRfO-JGao', title: 'Solve for Tomorrow', client: 'Samsung', format: 'Brand film', duration: '1:58', year: 2025, group: 'brand', cats: ['brand'], img: 'yt/TpnRfO-JGao.jpg',
    story: 'Samsung Solve for Tomorrow.', role: 'Production' },
  { slug: 'samarth-heroes-geetha-saleesh', id: 'IcEaD0Db1wA', title: 'Samarth Heroes: Geetha Saleesh', client: 'Hyundai', format: 'Brand film', year: 2024, group: 'brand', cats: ['brand'], img: 'Geetha-Saleesh-Samarth-by-Hyundai.png',
    story: 'Turning obstacles into opportunities with Geetha Saleesh.', role: 'Production' },
  { slug: 'pehchan-institute-badlaav-humse-hai', id: '0ViFQ-YS05Y', title: 'Pehchan Institute · Badlaav Humse Hai', client: 'AU Small Finance Bank × Network18', format: 'Branded series', year: 2023, group: 'brand', cats: ['brand'], img: 'Gazi-Khan-Barna-1.png',
    story: 'Badlaav Humse Hai, season 2, for AU Small Finance Bank and Network18.', role: 'Production' },
  { slug: 'samsung-anushka-menon', id: 'YOcGgzZe3i0', title: 'Anushka Menon', client: 'Samsung', format: 'Ad film', year: 2016, group: 'brand', cats: ['brand'], img: 'Samsung-Anushka-Menon.png',
    story: 'An ad film for Samsung.', role: 'Production' },
  { slug: 'naukri-rms', id: 'IhMZcKbwltM', title: 'Naukri RMS', client: 'Naukri', format: 'Product film', year: 2018, group: 'brand', cats: ['brand'], img: 'Naukri-RMS.png',
    story: 'A new-age recruitment solution, explained.', role: 'Production' },

  /* Archive: the older work, kept as the brief asks */
  { slug: 'dlf-emporio', id: 'Ygbw4mHHOIk', title: 'DLF Emporio', client: 'DLF', format: 'Brand film', year: 2016, group: 'archive', cats: ['brand'], img: 'DLF-Emporio.png',
    story: 'A brand film for DLF Emporio.', role: 'Production' },
  { slug: 'brookfield-properties-india-story', id: '-rla1RaliOU', title: 'Brookfield Properties India Story', client: 'Brookfield Properties', format: 'Corporate film', year: 2020, group: 'archive', cats: ['brand'], img: 'Brookfield-Properties-in-India.png',
    story: 'The India story of Brookfield Properties and Candor TechSpace.', role: 'Production' },
  { slug: 'gates-foundation-every-life-counts', id: '-is80pYdO7A', start: 11, title: 'Every Life Counts', client: 'Bill & Melinda Gates Foundation', format: 'Impact film', year: 2016, group: 'archive', cats: ['gov'], img: 'Bill-Gates.png',
    story: 'Every Life Counts, for the Bill & Melinda Gates Foundation.', role: 'Production' },
  { slug: 'nestle-educate-the-girl-child', id: '-B2Kn2mtPeM', title: '#EducateTheGirlChild', client: 'Nestlé', format: 'Campaign', year: 2018, group: 'archive', cats: ['brand'], img: 'Nestle-Educate-A-GirlChild.png',
    story: 'A campaign for Nestlé on educating the girl child.', role: 'Production' },
  { slug: 'westin-brand-film', id: 'idxIaUF3Pg0', title: 'Westin Brand Film', client: 'Westin', format: 'Brand film', year: 2017, group: 'archive', cats: ['brand'], img: 'Westin-Brand-Film-1.png',
    story: 'A brand film for Westin.', role: 'Production' },
  { slug: 'swachh-bharat-film-competition', id: 'IgIMKZ9oFgI', title: 'Swachh Bharat Film Competition', client: 'PIB India · ft. Amitabh Bachchan', format: 'Campaign', year: 2016, group: 'archive', cats: ['gov'], img: 'Swacch-Bharat.png',
    story: 'The Swachh Bharat Film Competition, featuring Amitabh Bachchan.', role: 'Production' },
];

export const filmBySlug = (slug) => FILMS.find((f) => f.slug === slug);
export const filmById = (id) => FILMS.find((f) => f.id === id);

/** Home: the strip of the six latest films. */
export const LATEST = ['ai-showreel', 'sheetal-devi', 'walmart-foundation-fpos', 'samsung-solve-for-tomorrow', 'ai-short-film', 'amfi-ek-hero-mujhme-bhi'];

/** Home hero: the showreel plays first, then these stills (each linked to its film). */
export const HERO_STILLS = [
  { slug: 'beyond-the-call-of-duty', img: 'Beyond-the-Call-of-Duty.png', pos: '50% 30%' },
  { slug: 'pehchan-institute-badlaav-humse-hai', img: 'Gazi-Khan-Barna-1.png' },
  { slug: 'samarth-heroes-geetha-saleesh', img: 'Geetha-Saleesh-Hyundai-Film.png' },
  { slug: 'westin-brand-film', img: 'Westin-Brand-Film-1.png' },
  { slug: 'dlf-emporio', img: 'DLF-Emporio.png' },
];

/** Home: four tiles, each with a one-liner (copy from the brief). */
export const HOME_TILES = [
  { title: 'AI Studio', line: 'Ad films, brand films and campaigns, made end to end with AI and directed by people who know story.', href: '/our-work/?filter=ai#work', img: 'yt/iPdPGvGT3S8.jpg', alt: 'Frame from the Artists at Core AI Showreel' },
  { title: 'Our Work', line: 'Documentaries, brand films and AI campaigns, all told with the same care.', href: '/our-work/', img: 'Beyond-the-Call-of-Duty.png', pos: '50% 30%', alt: 'Still from Beyond the Call of Duty: Indian UN peacekeepers' },
  { title: 'Clients', line: 'They brought the brief. We found the story.', href: '/clients/', img: 'yt/oJ2DzrsQs6o.jpg', alt: 'Still from the Walmart Foundation and S M Sehgal Foundation film' },
  { title: 'About Us', line: 'Ex-TV executives making documentaries, brand films and AI-led ads.', href: '/about-us/', img: 'BTS-17.jpg', pos: '50% 30%', alt: 'The Artists at Core crew on set with Amitabh Bachchan' },
];

/* ---------- AI Studio (shown on Our Work under the AI filter) ---------- */
export const AI_STUDIO = {
  headline: 'Made end to end with AI.|*Directed by people who know story.*',
  make: ['Ad films and campaigns', 'Short films and music videos', 'Explainers and multi-language versions'],
  steps: ['Script', 'Look development', 'Generation', 'Edit', 'Sound and grade', 'Delivery in every format'],
};

/* ---------- Clients ---------- */
/** Logos: [file id in scripts/media-sources.mjs, display name]. All one colour, same optical size. */
export const CLIENT_GROUPS = [
  {
    title: 'Brands',
    logos: [
      ['logo-hyundai', 'Hyundai'], ['logo-samsung', 'Samsung'], ['logo-microsoft', 'Microsoft'], ['logo-nestle', 'Nestlé'],
      ['logo-dlf', 'DLF'], ['logo-brookfield', 'Brookfield Properties'], ['logo-airtel', 'Airtel'], ['logo-amex', 'American Express'],
      ['logo-abinbev', 'AB InBev'], ['logo-naukri', 'Naukri.com'], ['logo-au', 'AU Small Finance Bank'], ['logo-star-health', 'Star Health Insurance'],
      ['logo-1finance', '1 Finance'], ['logo-binance', 'Binance'], ['logo-sii', 'Serum Institute of India'], ['logo-hakuhodo', 'Hakuhodo'],
      ['logo-matrix', 'Matrix'],
    ],
  },
  {
    title: 'Broadcasters and Platforms',
    logos: [
      ['logo-jiohotstar', 'JioHotstar'], ['logo-network18', 'Network18'], ['logo-news18', 'News18 Network'], ['logo-ndtv', 'NDTV'],
      ['logo-viacom18', 'Viacom18'], ['logo-voot', 'Voot'],
    ],
  },
  {
    title: 'Foundations and Institutions',
    logos: [
      ['logo-gates', 'Bill & Melinda Gates Foundation'], ['logo-unicef', 'UNICEF'], ['logo-walmart-foundation', 'Walmart Foundation'],
      ['logo-mfsh', 'AMFI · Mutual Funds Sahi Hai'],
    ],
  },
  {
    title: 'Government',
    logos: [['logo-mea', 'Ministry of External Affairs'], ['logo-un-peacekeeping', 'United Nations Peacekeeping']],
  },
];
export const ALL_LOGOS = CLIENT_GROUPS.flatMap((g) => g.logos);

/** Home logo band: a mix across the four groups. */
export const LOGO_BAND = [
  'logo-hyundai', 'logo-jiohotstar', 'logo-samsung', 'logo-gates', 'logo-microsoft', 'logo-network18', 'logo-walmart-foundation',
  'logo-dlf', 'logo-ndtv', 'logo-unicef', 'logo-nestle', 'logo-airtel', 'logo-mea', 'logo-amex', 'logo-mfsh', 'logo-brookfield',
].map((id) => ALL_LOGOS.find(([f]) => f === id));

/* ---------- About ---------- */
export const ABOUT = {
  headline: 'Ex-TV executives.|*Storytellers first.*',
  body: 'Artists at Core Films was founded by Richa Arora and Dheeraj Piplani, award-winning ex-TV executives. Today we make documentaries for streaming, brand films for some of India’s biggest names, and ad films made end to end with AI.',
};

/** photo: an image id once the client sends portraits (Richa's is still to come). */
export const FOUNDERS = [
  { name: 'Richa Arora', role: 'Co-founder and producer', email: 'richa@artistsatcore.com', photo: null, initials: 'RA' },
  { name: 'Dheeraj Piplani', role: 'Co-founder and producer', email: 'dheeraj@artistsatcore.com', photo: null, initials: 'DP' },
];

/** The crew at work: photos from the existing gallery. */
export const TEAM_PHOTOS = [
  ['BTS-7.jpg', 'The Artists at Core team with UN peacekeepers on location'],
  ['BTS-17.jpg', 'The crew on set with Amitabh Bachchan'],
  ['BTS-23.jpg', 'The crew filming an interview inside an office'],
];

/* ---------- Contact ---------- */
export const MAKING = [
  { value: 'ai', label: 'AI' },
  { value: 'non-fiction', label: 'Non-fiction' },
  { value: 'brand-film', label: 'Brand film' },
  { value: 'other', label: 'Other' },
];
export const TIMELINES = ['As soon as possible', 'Within a month', 'One to three months', 'Later this year', 'Not sure yet'];

export const FAQS = [
  { q: 'Where are you based?', a: 'Our studio is in Sector 49, Gurgaon. We shoot across Delhi NCR and all of India.' },
  { q: 'What do you make?', a: 'Documentaries and non-fiction for streaming and broadcast, brand films, and ad films and campaigns made end to end with AI.' },
  { q: 'How do your AI films work?', a: 'Script, look development, generation, edit, sound and grade, then delivery in every format. People who know story direct every frame.' },
  { q: 'What does a film cost?', a: 'It depends on the format, length and how much of it is shot or generated. Send us your brief and we will share a clear quote.' },
  // TODO(client): replace with the confirmed turnaround time (this was "[CONFIRM]" on the old site).
  { q: 'How long does a film take?', a: 'It depends on the format and length. We share a clear timeline with every quote.' },
];
