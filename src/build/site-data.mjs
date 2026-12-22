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
  /**
   * id: the showreel behind "Watch with sound".
   * background: YouTube id of the text-free cut that autoplays muted behind the home headline. The original
   * has captions burned in, which clash with the headline, so the hero opens on film stills until the
   * client sends the clean cut. Set the id here and it plays first again.
   */
  showreel: { id: 'hKTf4vDOjnE', background: null, poster: 'Beyond-the-Call-of-Duty.png' },
  /** Enquiries go to `to` with `cc` copied, through FormSubmit (see README, "Enquiry form"). */
  enquiry: { to: 'dheeraj@artistsatcore.com', cc: 'richa@artistsatcore.com' },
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
 * uploaded: the YouTube upload date, needed by the VideoObject markup.
 * Each film's cover is the client's final thumbnail, named after its slug (see FILM_COVERS in media-sources.mjs).
 */
const FILM_LIST = [
  /* AI — showreel first, then the short film, the song and the promo */
  { slug: 'ai-showreel', id: 'iPdPGvGT3S8', title: 'AI Showreel', client: AI_CLIENT, format: 'Showreel', duration: '1:54', year: 2026, uploaded: '2026-11-22T20:33:55-08:00', group: 'ai', cats: ['ai'],
    story: 'Ad films, brand films and campaigns, made end to end with AI.', role: AI_ROLE },
  { slug: 'ai-short-film', id: 'xaNYbCmdhHA', title: 'The Healthy Herd', client: AI_CLIENT, format: 'Short film', duration: '1:53', year: 2026, uploaded: '2026-11-22T20:38:34-08:00', group: 'ai', cats: ['ai'],
    story: 'A short film made end to end with AI, directed by people who know story.', role: AI_ROLE },
  { slug: 'ai-song', id: 'rQAXccuL54E', title: 'Banga Bagh', client: AI_CLIENT, format: 'Music video', duration: '0:50', year: 2026, uploaded: '2026-11-22T20:42:22-08:00', group: 'ai', cats: ['ai'],
    story: 'A music video made end to end with AI.', role: AI_ROLE },
  { slug: 'ai-promo', id: 'jZmoNtU7DnA', title: 'Rise of the Tigers', client: AI_CLIENT, format: 'Promo', duration: '0:40', year: 2026, uploaded: '2026-11-22T20:44:20-08:00', group: 'ai', cats: ['ai'],
    story: 'A 40-second promo made end to end with AI.', role: AI_ROLE },

  /* Non-fiction */
  { slug: 'sheetal-devi', id: 'OMskj5vWGdw', title: 'Sheetal Devi', client: 'Hyundai', format: 'Documentary', duration: '19:15', year: 2024, uploaded: '2024-09-10T01:20:12-07:00', group: 'nonfiction', cats: ['nonfiction'],
    story: 'The story of an archer and her aim. We filmed it with empathy, so her talent leads and labels stay out of the way.', role: 'Production' },
  { slug: 'yogesh-kathuniya', id: 'PmdEATRDIuM', title: 'Flight of Faith: Yogesh Kathuniya', client: 'Hyundai', format: 'Documentary', duration: '22:36', year: 2024, uploaded: '2024-02-28T06:55:39-08:00', group: 'nonfiction', cats: ['nonfiction'],
    story: 'The journey of Paralympic discus thrower Yogesh Kathuniya.', role: 'Production' },
  { slug: 'beyond-the-call-of-duty', id: 'UydFmYCLmxE', title: 'Beyond the Call of Duty', client: 'Indian Peacekeepers at the UN', format: 'Documentary', duration: '30:27', year: 2020, uploaded: '2020-03-17T05:36:37-07:00', group: 'nonfiction', cats: ['nonfiction', 'gov'],
    story: 'Indian peacekeepers at work across four continents. We travelled with the story by helicopter, by river and on foot.', role: 'Production' },
  { slug: 'the-strongest-link', id: 'quzpjhlsvIU', title: 'The Strongest Link: Women Warriors of Chandmari', client: 'CNN-News18', format: 'Documentary', duration: '22:02', year: 2021, uploaded: '2021-06-24T04:11:38-07:00', group: 'nonfiction', cats: ['nonfiction'],
    story: 'The women warriors of Chandmari, for CNN-News18.', role: 'Production' },

  /* Brand films */
  { slug: 'walmart-foundation-fpos', id: 'oJ2DzrsQs6o', title: 'Cultivating a Culture of Prosperity through FPOs', client: 'Walmart Foundation × S M Sehgal Foundation', format: 'Brand film', duration: '5:33', year: 2025, uploaded: '2026-11-22T02:56:05-08:00', place: 'Kolar and Prayagraj (Allahabad)', group: 'brand', cats: ['brand', 'gov'],
    story: 'From Kolar to Prayagraj, women farmers show what can change when a community grows and earns together.', role: 'Production' },
  { slug: 'amfi-ek-hero-mujhme-bhi', id: '1yH44MmODho', title: 'Ek Hero Mujhme Bhi', client: 'AMFI · Network18', format: 'Brand film', duration: '1:30', year: 2025, uploaded: '2026-11-22T02:59:55-08:00', group: 'brand', cats: ['brand'],
    story: '180 films in five months, across 10 states and 10 languages. Real people, real struggles, and how they still made investing a priority.', role: 'Production' },
  { slug: 'amfi-hardesh-chawla', id: 'jQ05W0gJoxw', title: 'Nivesh Ka Sahi Kadam', client: 'AMFI · CNBC-TV18', format: 'Brand film', duration: '1:00', year: 2025, uploaded: '2026-11-22T03:02:47-08:00', group: 'brand', cats: ['brand'],
    story: '180 films in five months, across 10 states and 10 languages. Real people, real struggles, and how they still made investing a priority.', role: 'Production' },
  { slug: 'samarth-by-hyundai-geeta-rao', id: '8JsYj3YoxXg', title: 'Samarth by Hyundai with Geeta Rao', client: 'Hyundai · NDTV Profit', format: 'Brand film', duration: '1:36', year: 2024, uploaded: '2026-11-22T03:10:02-08:00', group: 'brand', cats: ['brand'],
    story: 'Samarth by Hyundai with Geeta Rao, on NDTV Profit.', role: 'Production' },
  { slug: 'samarth-heroes-sumarty', id: '5j7zN_EsIaY', title: 'Samarth Heroes: Sumarty', client: 'Hyundai', format: 'Brand film', duration: '1:31', year: 2024, uploaded: '2026-11-22T03:15:22-08:00', group: 'brand', cats: ['brand'],
    story: 'Rising above and breaking barriers with Sumarty.', role: 'Production' },
  { slug: 'samsung-solve-for-tomorrow', id: 'TpnRfO-JGao', title: 'Solve for Tomorrow', client: 'Samsung', format: 'Brand film', duration: '1:58', year: 2025, uploaded: '2025-01-23T19:03:45-08:00', group: 'brand', cats: ['brand'],
    story: 'Young innovators with ideas for real problems. We filmed these rising stars while their journeys were still unfolding.', role: 'Production' },
  { slug: 'samarth-heroes-geetha-saleesh', id: 'IcEaD0Db1wA', title: 'Samarth Heroes: Geetha Saleesh', client: 'Hyundai', format: 'Brand film', duration: '1:32', year: 2024, uploaded: '2024-05-17T00:58:23-07:00', group: 'brand', cats: ['brand'],
    story: 'The story of a founder and the business she built. We let her ambition and her work do the talking.', role: 'Production' },
  { slug: 'pehchan-institute-badlaav-humse-hai', id: '0ViFQ-YS05Y', title: 'Pehchan Institute · Badlaav Humse Hai', client: 'AU Small Finance Bank × Network18', format: 'Branded series', duration: '3:40', year: 2023, uploaded: '2023-12-23T00:58:25-08:00', group: 'brand', cats: ['brand'],
    story: 'Badlaav Humse Hai, season 2, for AU Small Finance Bank and Network18.', role: 'Production' },
  { slug: 'samsung-anushka-menon', id: 'YOcGgzZe3i0', title: 'Anushka Menon', client: 'Samsung', format: 'Ad film', duration: '0:30', year: 2016, uploaded: '2016-08-26T03:33:21-07:00', group: 'brand', cats: ['brand'],
    story: 'An ad film for Samsung.', role: 'Production' },
  { slug: 'naukri-rms', id: 'IhMZcKbwltM', title: 'Naukri RMS', client: 'Naukri', format: 'Product film', duration: '2:06', year: 2018, uploaded: '2018-04-30T02:22:09-07:00', group: 'brand', cats: ['brand'],
    story: 'A new-age recruitment solution, explained.', role: 'Production' },

  /* Archive: the older work, kept as the brief asks */
  { slug: 'dlf-emporio', id: 'Ygbw4mHHOIk', title: 'DLF Emporio', client: 'DLF', format: 'Brand film', duration: '0:30', year: 2016, uploaded: '2016-08-26T03:33:56-07:00', group: 'archive', cats: ['brand'],
    story: 'A brand film for DLF Emporio.', role: 'Production' },
  { slug: 'brookfield-properties-india-story', id: '-rla1RaliOU', title: 'Brookfield Properties India Story', client: 'Brookfield Properties', format: 'Corporate film', duration: '2:10', year: 2020, uploaded: '2020-04-02T22:32:59-07:00', group: 'archive', cats: ['brand'],
    story: 'The India story of Brookfield Properties and Candor TechSpace.', role: 'Production' },
  { slug: 'gates-foundation-every-life-counts', id: '-is80pYdO7A', start: 11, title: 'Every Life Counts', client: 'Bill & Melinda Gates Foundation', format: 'Impact film', duration: '1:15', year: 2016, uploaded: '2016-08-26T03:34:34-07:00', group: 'archive', cats: ['gov'],
    story: 'Every Life Counts, for the Bill & Melinda Gates Foundation.', role: 'Production' },
  { slug: 'nestle-educate-the-girl-child', id: '-B2Kn2mtPeM', title: '#EducateTheGirlChild', client: 'Nestlé', format: 'Campaign', duration: '0:45', year: 2018, uploaded: '2018-03-10T17:14:42-08:00', group: 'archive', cats: ['brand'],
    story: 'A campaign for Nestlé on educating the girl child.', role: 'Production' },
  { slug: 'westin-brand-film', id: 'idxIaUF3Pg0', title: 'Westin Brand Film', client: 'Westin', format: 'Brand film', duration: '0:30', year: 2017, uploaded: '2017-01-24T23:07:06-08:00', group: 'archive', cats: ['brand'],
    story: 'A brand film for Westin.', role: 'Production' },
  { slug: 'swachh-bharat-film-competition', id: 'IgIMKZ9oFgI', title: 'Swachh Bharat Film Competition', client: 'PIB India · ft. Amitabh Bachchan', format: 'Campaign', duration: '1:07', year: 2016, uploaded: '2016-08-18T04:57:29-07:00', group: 'archive', cats: ['gov'],
    story: 'The Swachh Bharat Film Competition, featuring Amitabh Bachchan.', role: 'Production' },
];
export const FILMS = FILM_LIST.map((f) => ({ ...f, img: `cover-${f.slug}` }));

export const filmBySlug = (slug) => FILMS.find((f) => f.slug === slug);
export const filmById = (id) => FILMS.find((f) => f.id === id);

/** Home: the strip of the six latest films. */
export const LATEST = ['ai-showreel', 'sheetal-devi', 'walmart-foundation-fpos', 'samsung-solve-for-tomorrow', 'ai-short-film', 'amfi-ek-hero-mujhme-bhi'];

/** Home hero stills, each linked to its film. Only frames with no text in them, so nothing runs behind the headline. */
export const HERO_STILLS = [
  { slug: 'beyond-the-call-of-duty', img: 'Beyond-the-Call-of-Duty.png', pos: '50% 30%' },
  { slug: 'ai-showreel', img: 'yt/iPdPGvGT3S8.jpg' },
  { slug: 'sheetal-devi', img: 'yt/OMskj5vWGdw.jpg', pos: '50% 35%' },
  { slug: 'pehchan-institute-badlaav-humse-hai', img: 'Gazi-Khan-Barna-1.png' },
  { slug: 'samarth-heroes-geetha-saleesh', img: 'Geetha-Saleesh-Hyundai-Film.png' },
  { slug: 'westin-brand-film', img: 'Westin-Brand-Film-1.png' },
];

/** Home: four tiles, each with a one-liner (copy from the brief, images from the client's final set). */
export const HOME_TILES = [
  { title: 'AI Studio', line: 'Ad films, brand films and campaigns, made end to end with AI and directed by people who know story.', href: '/our-work/?filter=ai#work', img: 'homepage-ai-studio', alt: 'Frame from Rise of the Tigers, an AI promo: a rugby team walking out under stadium lights' },
  { title: 'Our Work', line: 'Documentaries, brand films and AI campaigns, all told with the same care.', href: '/our-work/', img: 'homepage-our-work', alt: 'Still from Beyond the Call of Duty: Indian UN peacekeepers' },
  { title: 'Clients', line: 'They brought the brief. We found the story.', href: '/clients/', img: 'homepage-clients', alt: 'Stills from the Walmart Foundation, Hyundai and Samsung films' },
  { title: 'About Us', line: 'Ex-TV executives making documentaries, brand films and AI-led ads.', href: '/about-us/', img: 'homepage-about-us', alt: 'A camera rig on a crane at a stadium shoot' },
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

/** photo: an image id once the client sends portraits. Until then the card shows the name and bio only. */
export const FOUNDERS = [
  {
    name: 'Richa Arora', role: 'Co-founder and producer', email: 'richa@artistsatcore.com', photo: null,
    bio: 'Where others see footage, Richa sees meaning. Richa began at ANI, made environment films at TERI, then spent 13 years at NDTV, where Richa was Group Head, On-Air Marketing and Promotions. A Chevening Scholar, Richa studied television journalism at Cardiff University and at IIMC, Delhi, and has won Promax Global and Promax Asia awards. At Artists at Core Films, Richa leads story, script and production.',
  },
  {
    name: 'Dheeraj Piplani', role: 'Co-founder and director', email: 'dheeraj@artistsatcore.com', photo: null,
    bio: 'Dheeraj has filmed governments, brands and human beings, and treats all three with equal seriousness. A former senior editor at Aaj Tak and Times Now, Dheeraj moved from the newsroom to documentaries in 2013. Dheeraj’s work has won awards at the World Media Festival in Germany and at Goafest. At Artists at Core Films, Dheeraj directs, on location and in the edit.',
  },
];
export const FOUNDERS_TOGETHER = 'Together they founded Artists at Core Films in 2017. Their Samarth by Hyundai documentaries won Best Social Awareness Campaign at the ITA Awards.';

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
