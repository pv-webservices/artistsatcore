/** Every image the site uses. `name` is the original file in public/ (or a generated id). */
const still = (name) => ({ name, trimBars: true, widths: [640, 1024, 1600], quality: 82 });
const bts = (name) => ({ name, widths: [480, 960, 1600], quality: 78 });
const gen = (name) => ({ name, generated: true, widths: [640, 1024, 1536], quality: 80 });

/** The client's final artwork (23 Dec 2026): one 1920x1080 cover per film, named after the film's slug. */
const FINAL_DIR = 'new material/23-12-2026 Content & doc';
const final = (name, file, extra = {}) => ({ name, file: `${FINAL_DIR}/${file}.jpg.jpeg`, widths: [640, 1024, 1600, 1920], quality: 84, ...extra });
export const FILM_COVERS = [
  'ai-showreel', 'ai-short-film', 'ai-song', 'ai-promo', 'sheetal-devi', 'yogesh-kathuniya', 'beyond-the-call-of-duty',
  'the-strongest-link', 'walmart-foundation-fpos', 'amfi-ek-hero-mujhme-bhi', 'amfi-hardesh-chawla',
  'samarth-by-hyundai-geeta-rao', 'samarth-heroes-sumarty', 'samsung-solve-for-tomorrow', 'samarth-heroes-geetha-saleesh',
  'pehchan-institute-badlaav-humse-hai', 'samsung-anushka-menon', 'naukri-rms', 'dlf-emporio',
  'brookfield-properties-india-story', 'gates-foundation-every-life-counts', 'nestle-educate-the-girl-child',
  'westin-brand-film', 'swachh-bharat-film-competition',
];
const HOME_IMAGES = ['homepage-ai-studio', 'homepage-our-work', 'homepage-clients', 'homepage-about-us'];

/** Text-free frames for the home hero. */
const HERO_STILLS = ['Beyond-the-Call-of-Duty.png', 'Gazi-Khan-Barna-1.png', 'Geetha-Saleesh-Hyundai-Film.png', 'Westin-Brand-Film-1.png'];
/** HD frames (1280px) taken from the films' own YouTube uploads. */
const HERO_YT_STILLS = ['yt/iPdPGvGT3S8.jpg', 'yt/OMskj5vWGdw.jpg'];

/**
 * About Us, "Behind the scenes", in display order. The client asked for 19 photos to go and for the best 12 to 15
 * of the rest to stay. The grid gives photos 1 and 8 a large tile, and 5 and 12 a wide one.
 */
export const BTS_PHOTOS = [
  'BTS-3.jpeg', 'BTS-24.jpg', 'BTS-10.jpeg', 'BTS-18.jpg', 'BTS-19.jpg', 'BTS-12.jpeg', 'BTS-33.jpg', 'BTS-20-scaled.jpg',
  'BTS-30-scaled.jpg', 'BTS-8.jpg', 'BTS-1.jpeg', 'BTS-5.jpg', 'BTS-5.jpeg', 'BTS-25-scaled.jpg', 'BTS-11.jpg',
];
/** Used elsewhere on About Us: the intro image and the three team photos. */
const ABOUT_PHOTOS = ['BTS-2.png', 'BTS-7.jpg', 'BTS-17.jpg', 'BTS-23.jpg'];

/**
 * Client logos, from the uniform white logo pack (public/new material/all_30_logos/transparent_white).
 * Each one is recoloured to a single ink colour so the wall reads as one set on white.
 */
const LOGO_DIR = 'new material/all_30_logos/transparent_white';
export const CLIENT_LOGOS = {
  'logo-dlf': '01_dlf.png',
  'logo-hyundai': '02_hyundai.png',
  'logo-nestle': '03_nestle.png',
  'logo-microsoft': '04_microsoft.png',
  'logo-amex': '05_american_express.png',
  'logo-airtel': '06_airtel.png',
  'logo-abinbev': '07_abinbev.png',
  'logo-gates': '08_bill_melinda_gates_foundation.png',
  'logo-unicef': '09_unicef.png',
  'logo-un-peacekeeping': '10_un_peacekeeping.png',
  'logo-mea': '11_ministry_of_external_affairs.png',
  'logo-brookfield': '12_brookfield_properties.png',
  'logo-ndtv': '13_ndtv.png',
  'logo-network18': '14_network18.png',
  'logo-news18': '15_news18.png',
  'logo-viacom18': '16_viacom18.png',
  'logo-voot': '17_voot.png',
  'logo-naukri': '18_naukri.png',
  'logo-au': '19_au_small_finance_bank.png',
  'logo-1finance': '20_1finance.png',
  'logo-sii': '21_serum_institute_of_india.png',
  'logo-hakuhodo': '22_hakuhodo.png',
  'logo-matrix': '23_matrix.png',
  'logo-mfsh': '25_mutual_funds_2.png',
  'logo-binance': '26_binance.png',
  'logo-walmart-foundation': '27_walmart_foundation.png',
  'logo-star-health': '28_star_health.png',
  'logo-samsung': '29_samsung.png',
  'logo-jiohotstar': '30_jiohotstar.png',
};

export const GENERATED = ['ai-hybrid', 'ai-studio', 'svc-post', 'svc-vr', 'svc-avatar'];

export const MEDIA_SOURCES = [
  ...FILM_COVERS.map((slug) => final(`cover-${slug}`, slug, { share: true })),
  ...HOME_IMAGES.map((name) => final(name, name)),
  ...HERO_STILLS.map(still),
  ...HERO_YT_STILLS.map((name) => ({ ...still(name), widths: [640, 960, 1280] })),
  ...[...ABOUT_PHOTOS, ...BTS_PHOTOS].map(bts),
  ...Object.entries(CLIENT_LOGOS).map(([name, file]) => ({ name, file: `${LOGO_DIR}/${file}`, logo: true, width: 480 })),
  // The AI-generated illustrations are no longer placed on any page (the brief wants real film stills).
  // Add `...GENERATED.map(gen)` back here to bring them in again.
];
export const generatedSource = gen;
