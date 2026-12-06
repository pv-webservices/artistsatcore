/** Every image the site uses. `name` is the original file in public/ (or a generated id). */
const still = (name) => ({ name, trimBars: true, widths: [640, 1024, 1600], quality: 82 });
const bts = (name) => ({ name, widths: [480, 960, 1600], quality: 78 });
const gen = (name) => ({ name, generated: true, widths: [640, 1024, 1536], quality: 80 });

export const FILM_STILLS = [
  'DLF-Emporio.png', 'Brookfield-Properties-in-India.png', 'Bill-Gates.png', 'Geetha-Saleesh-Hyundai-Film.png',
  'Geetha-Saleesh-Samarth-by-Hyundai.png', 'Beyond-Duty.png', 'Beyond-the-Call-of-Duty.png', 'The-Strongest-Link.png',
  'Swacch-Bharat.png', 'Naukri-RMS.png', 'Naukri-RMS-1.png', 'Nestle-Educate-A-GirlChild.png', 'Westin-Brand-Film.png',
  'Westin-Brand-Film-1.png', 'Samsung-Anushka-Menon.png', 'Gazi-Khan-Barna-1.png', 'Gazi-Khan-Barna.png',
];

/** HD frames (1280px) taken from the films' own YouTube uploads, for films with no supplied still yet. */
export const YT_STILLS = [
  'hKTf4vDOjnE', 'iPdPGvGT3S8', 'xaNYbCmdhHA', 'rQAXccuL54E', 'jZmoNtU7DnA', 'OMskj5vWGdw', 'PmdEATRDIuM',
  'oJ2DzrsQs6o', '1yH44MmODho', 'jQ05W0gJoxw', '8JsYj3YoxXg', '5j7zN_EsIaY', 'TpnRfO-JGao',
].map((id) => `yt/${id}.jpg`);

export const BTS_PHOTOS = [
  'BTS-1.jpeg', 'BTS-1.jpg', 'BTS-1.png', 'BTS-10.jpeg', 'BTS-10.jpg', 'BTS-10.png', 'BTS-11.jpeg', 'BTS-11.jpg',
  'BTS-11.png', 'BTS-12-A.jpg', 'BTS-12.jpeg', 'BTS-12.jpg', 'BTS-13.jpg', 'BTS-13.png', 'BTS-14-1.jpg', 'BTS-14.jpg',
  'BTS-15.jpg', 'BTS-16.jpg', 'BTS-17.jpg', 'BTS-18.jpg', 'BTS-19.jpg', 'BTS-2.jpeg', 'BTS-2.jpg', 'BTS-2.png',
  'BTS-20-scaled.jpg', 'BTS-21-scaled.jpg', 'BTS-22.jpg', 'BTS-23.jpg', 'BTS-24.jpg', 'BTS-25-scaled.jpg',
  'BTS-26-scaled.jpg', 'BTS-27-scaled.jpg', 'BTS-28-scaled.jpg', 'BTS-29-scaled.jpg', 'BTS-30-scaled.jpg',
  'BTS-31-scaled.jpg', 'BTS-33.jpg', 'BTS-3.jpeg', 'BTS-3.jpg', 'BTS-3.png', 'BTS-4.jpeg', 'BTS-4.jpg', 'BTS-4.png',
  'BTS-5.jpeg', 'BTS-5.jpg', 'BTS-5.png', 'BTS-6.jpeg', 'BTS-6.jpg', 'BTS-6.png', 'BTS-7.jpeg', 'BTS-7.jpg',
  'BTS-7.png', 'BTS-8.jpeg', 'BTS-8.jpg', 'BTS-8.png', 'BTS-9.jpeg', 'BTS-9.jpg', 'BTS-9.png',
];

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
  ...FILM_STILLS.map(still),
  ...YT_STILLS.map((name) => ({ ...still(name), widths: [640, 960, 1280] })),
  ...BTS_PHOTOS.map(bts),
  ...Object.entries(CLIENT_LOGOS).map(([name, file]) => ({ name, file: `${LOGO_DIR}/${file}`, logo: true, width: 480 })),
  // The AI-generated illustrations are no longer placed on any page (the brief wants real film stills).
  // Add `...GENERATED.map(gen)` back here to bring them in again.
];
export const generatedSource = gen;
