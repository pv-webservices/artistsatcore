/** Sections that belong to a single page, including the generated per-film pages. */
import {
  SITE, FILMS, WORK_FILTERS, WORK_GROUPS, AI_STUDIO, CLIENT_GROUPS, ABOUT, FOUNDERS, FOUNDERS_TOGETHER, TEAM_PHOTOS, MAKING, TIMELINES,
  filmBySlug,
} from './site-data.mjs';
import { BTS_PHOTOS } from '../../scripts/media-sources.mjs';
import { img, largest, shareImage, esc, ICONS, btn, heading, eyebrow, socialIcon } from './ui.mjs';
import { filmCard, filmHref, logoItem, ytHref, quoteBand } from './sections.mjs';
import { head } from './layout.mjs';

/* ---------- Our Work ---------- */
function aiStudio() {
  return `<div class="aistudio" data-ai-panel>
    <div class="aistudio__head">
      ${eyebrow('AI Studio')}
      ${heading(AI_STUDIO.headline, { cls: 'h2 aistudio__title' })}
    </div>
    <div class="aistudio__cols">
      <div data-reveal><h3 class="aistudio__h">What we make</h3><ul class="aistudio__list">${AI_STUDIO.make.map((m) => `<li>${m}</li>`).join('')}</ul></div>
      <div data-reveal><h3 class="aistudio__h">How it works</h3><ol class="aistudio__steps">${AI_STUDIO.steps.map((s, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span>${s}</li>`).join('')}</ol></div>
    </div>
  </div>`;
}

export function workGrid() {
  const groups = WORK_GROUPS.map((g) => {
    const films = FILMS.filter((f) => f.group === g.key);
    return `<div class="wgroup" data-wgroup="${g.key}">
      <h2 class="wgroup__h"><span>${g.title}</span><small data-wgroup-count>${films.length}</small></h2>
      <div class="work__grid">${films.map((f) => filmCard(f, { group: g.key })).join('')}</div>
    </div>`;
  }).join('');
  return `<section class="work" id="work" aria-label="Films">
  <div class="filterbar" data-filterbar>
    <div class="wrap">
      <div class="filters" role="toolbar" aria-label="Filter films" data-filters>${WORK_FILTERS.map(
        (f, i) => `<button type="button" class="filter${i === 0 ? ' is-active' : ''}" data-filter="${f.key}" aria-pressed="${i === 0}">${f.label}</button>`,
      ).join('')}</div>
    </div>
  </div>
  <div class="wrap work__body">
    ${aiStudio()}
    <div data-work-grid>${groups}</div>
  </div>
</section>`;
}

/* ---------- Film pages (one per film, generated from FILMS) ---------- */
/** "22:02" -> "PT22M2S" */
const isoDuration = (d) => {
  const [m, s] = d.split(':').map(Number);
  return `PT${m ? `${m}M` : ''}${s ? `${s}S` : ''}`;
};

/** Lets the film appear in Google's video results. */
const videoLd = (f) => ({
  '@context': 'https://schema.org',
  '@type': 'VideoObject',
  name: f.title,
  description: f.story,
  thumbnailUrl: [SITE.url + shareImage(f.img)],
  uploadDate: f.uploaded,
  duration: isoDuration(f.duration),
  embedUrl: `https://www.youtube.com/embed/${f.id}`,
  url: SITE.url + filmHref(f),
  publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
});

export function filmHead({ slug }) {
  const f = filmBySlug(slug);
  return head({
    title: `${f.title} · ${f.client} | Artists at Core Films`,
    desc: `${f.story} ${f.format} by Artists at Core Films for ${f.client}.`.slice(0, 300),
    path: filmHref(f),
    image: shareImage(f.img),
    ld: videoLd(f),
  });
}

export function filmPage({ slug }) {
  const f = filmBySlug(slug);
  const facts = [
    ['Client', f.client],
    ['Our role', f.role],
    ['Format', f.format],
    ['Length', f.duration],
    ['Year', f.year],
    ['Location', f.place],
  ].filter(([, v]) => v);
  const pool = FILMS.filter((o) => o.slug !== f.slug);
  const related = [...pool.filter((o) => o.group === f.group), ...pool.filter((o) => o.group !== f.group)].slice(0, 3);
  return `<article class="film" data-film>
  <header class="wrap film__head">
    <nav class="crumbs" aria-label="Breadcrumb" data-reveal><a href="/">Home</a><span aria-hidden="true">/</span><a href="/our-work/">Our Work</a><span aria-hidden="true">/</span><span aria-current="page">${esc(f.title)}</span></nav>
    ${eyebrow([f.format, f.year].filter(Boolean).join(' · '))}
    <h1 class="h1 film__title" data-reveal>${esc(f.title)}</h1>
    <p class="lead film__story" data-reveal>${esc(f.story)}</p>
  </header>
  <div class="wrap">
    <div class="player" data-player data-id="${f.id}"${f.start ? ` data-start="${f.start}"` : ''} data-title="${esc(f.title)}">
      ${img(f.img, { alt: `Cover of ${f.title}`, sizes: '(max-width: 1680px) 100vw, 1600px', eager: true, priority: true, pos: f.pos || '' })}
      <button class="player__btn" type="button" data-player-play aria-label="Play ${esc(f.title)}"><span>${ICONS.play}</span>Play film${f.duration ? ` · ${f.duration}` : ''}</button>
    </div>
  </div>
  <div class="wrap film__facts">
    <dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <div class="film__links">
      ${btn('All our work', '/our-work/', { variant: 'outline', icon: 'arrow' })}
      <a class="text-link" href="${ytHref(f)}" target="_blank" rel="noopener">Watch on YouTube ${ICONS.arrowUp}</a>
    </div>
  </div>
</article>
<section class="section section--line related" aria-labelledby="rel-h">
  <div class="wrap">
    <div class="sec-head">${heading('More films', { id: 'rel-h' })}</div>
    <div class="work__grid">${related.map((r) => filmCard(r)).join('')}</div>
  </div>
</section>
${quoteBand()}`;
}

/* ---------- Clients ---------- */
export function clientWall() {
  return `<section class="clients section" aria-label="Client logos">
  <div class="wrap">${CLIENT_GROUPS.map(
    (g, i) => `<div class="cgroup" data-reveal>
      <h2 class="cgroup__h"><span>${String(i + 1).padStart(2, '0')}</span>${g.title}</h2>
      <ul class="logos">${g.logos.map(logoItem).join('')}</ul>
    </div>`,
  ).join('')}</div>
</section>`;
}

/* ---------- About Us ---------- */
export function aboutIntro() {
  return `<section class="about section" aria-label="Who we are">
  <div class="wrap about__grid">
    <p class="about__body" data-reveal>${ABOUT.body}</p>
    <figure class="about__media" data-reveal>${img('BTS-2.png', { alt: 'A camera rig on a crane at a stadium shoot', sizes: '(max-width: 900px) 92vw, 46vw' })}</figure>
  </div>
</section>`;
}

export function founders() {
  const card = (p) => `<li class="founder" data-reveal>
    ${p.photo ? `<div class="founder__portrait">${img(p.photo, { alt: `Portrait of ${p.name}`, sizes: '(max-width: 700px) 92vw, 46vw' })}</div>` : ''}
    <h3 class="founder__name">${p.name}</h3>
    <p class="founder__role">${p.role}</p>
    <p class="founder__bio">${p.bio}</p>
    <a class="founder__mail" href="mailto:${p.email}">${p.email}</a>
  </li>`;
  return `<section class="founders section section--line" aria-labelledby="fo-h">
  <div class="wrap">
    <div class="sec-head">${heading('Founders', { id: 'fo-h' })}</div>
    <ul class="founders__grid">${FOUNDERS.map(card).join('')}</ul>
    <p class="founders__together" data-reveal>${FOUNDERS_TOGETHER}</p>
  </div>
</section>`;
}

export function team() {
  return `<section class="team section section--line" aria-labelledby="team-h">
  <div class="wrap">
    <div class="sec-head">
      ${heading('The team', { id: 'team-h' })}
      <p class="sec-head__aside" data-reveal>Film fanatics, designers and seasoned producers, on set and on location across India.</p>
    </div>
    <ul class="team__grid">${TEAM_PHOTOS.map(([f, alt]) => `<li data-reveal>${img(f, { alt, sizes: '(max-width: 700px) 92vw, 31vw' })}</li>`).join('')}</ul>
  </div>
</section>`;
}

export function btsGrid() {
  const list = BTS_PHOTOS;
  return `<section class="bts section section--line" id="behind-the-scenes" aria-labelledby="bts-h">
  <div class="wrap">
    <div class="sec-head">
      ${heading('Behind the scenes', { id: 'bts-h' })}
      <p class="sec-head__aside" data-reveal>Studios and stadiums, deserts and Himalayan villages.</p>
    </div>
    <div class="bts__grid" data-gallery>${list
      .map(
        (f, i) => `<a class="bts__item" href="${largest(f)}" data-lb-index="${i}" aria-label="Open photo ${i + 1} of ${list.length}">${img(f, {
          alt: `Behind the scenes with Artists at Core Films, photo ${i + 1}`,
          sizes: '(max-width: 600px) 46vw, (max-width: 1100px) 31vw, 25vw',
        })}</a>`,
      )
      .join('')}</div>
  </div>
</section>`;
}

/* ---------- Contact ---------- */
function timelineSelect() {
  return `<div class="field field--select" data-select>
    <label class="field__label" id="tl-label">Timeline</label>
    <input type="hidden" name="timeline" value="" data-select-input>
    <button type="button" class="select__btn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="tl-label tl-value" data-select-btn>
      <span id="tl-value" class="select__value is-placeholder" data-select-value>When do you need it?</span>
      <span class="select__chev">${ICONS.chevron}</span>
    </button>
    <ul class="select__list" role="listbox" tabindex="-1" aria-labelledby="tl-label" data-select-list hidden>${TIMELINES.map(
      (t, i) => `<li role="option" id="tl-${i}" data-value="${esc(t)}" aria-selected="false"><span>${t}</span><span class="select__tick">✓</span></li>`,
    ).join('')}</ul>
  </div>`;
}

export function contactBlock() {
  return `<section class="contact section" id="enquire" aria-label="Enquiry form and contact details">
  <div class="wrap contact__grid">
    <form class="form" action="https://formsubmit.co/${SITE.enquiry.to}" data-endpoint="https://formsubmit.co/ajax/${SITE.enquiry.to}" method="post" novalidate data-form>
      <input type="hidden" name="_cc" value="${SITE.enquiry.cc}">
      <input type="hidden" name="_subject" value="New enquiry from the website">
      <input type="hidden" name="_template" value="table">
      <div class="form__grid">
        <div class="field"><label class="field__label" for="f-name">Name *</label><input id="f-name" name="name" type="text" autocomplete="name" required maxlength="100"><p class="field__err" aria-live="polite"></p></div>
        <div class="field"><label class="field__label" for="f-company">Company</label><input id="f-company" name="company" type="text" autocomplete="organization" maxlength="120"></div>
        <div class="field"><label class="field__label" for="f-email">Email *</label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="150"><p class="field__err" aria-live="polite"></p></div>
        <div class="field"><label class="field__label" for="f-phone">Phone</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="20"><p class="field__err" aria-live="polite"></p></div>
        <fieldset class="field field--full field--choice" data-choice>
          <legend class="field__label">What are you making? *</legend>
          <div class="choices">${MAKING.map(
            (m) => `<label class="choice"><input type="radio" name="making" value="${m.value}" required><span>${m.label}</span></label>`,
          ).join('')}</div>
          <p class="field__err" aria-live="polite"></p>
        </fieldset>
        ${timelineSelect()}
        <div class="field field--full"><label class="field__label" for="f-msg">Message *</label><textarea id="f-msg" name="message" rows="5" required maxlength="3000" placeholder="The story, the audience, any references…"></textarea><p class="field__err" aria-live="polite"></p></div>
        <div class="hp" aria-hidden="true"><label for="f-honey">Leave this empty</label><input id="f-honey" name="_honey" type="text" tabindex="-1" autocomplete="off"></div>
      </div>
      <div class="form__foot">
        <button class="btn btn--accent" type="submit" data-submit><span class="btn__label">Send</span><span class="btn__icon">${ICONS.arrowUp}</span></button>
        <p class="form__note">We reply within one working day.</p>
      </div>
      <div class="form__status" role="status" aria-live="polite" data-form-status></div>
    </form>
    <aside class="contact__info" aria-label="Contact details">
      <a class="wa-card" href="${SITE.whatsapp}" target="_blank" rel="noopener"><span class="wa-card__icon">${ICONS.whatsapp}</span><span><b>WhatsApp us</b><small>${SITE.phones[0].label}</small></span>${ICONS.arrowUp}</a>
      <div class="info"><h2 class="info__h">Studio</h2><a href="${SITE.address.map}" target="_blank" rel="noopener">${SITE.address.full}</a></div>
      <div class="info"><h2 class="info__h">Call</h2><p>${SITE.phones.map((p) => `<a href="${p.href}">${p.label}</a>`).join('<span aria-hidden="true"> | </span>')}</p></div>
      <div class="info"><h2 class="info__h">Email</h2><p>${SITE.emails.map((e) => `<a href="mailto:${e}">${e}</a>`).join('<span aria-hidden="true"> | </span>')}</p></div>
      <div class="info"><h2 class="info__h">Follow</h2><div class="social">${SITE.social.map((s) => `<a href="${s.href}" target="_blank" rel="noopener" aria-label="${s.label}">${socialIcon(s.label)}</a>`).join('')}</div></div>
    </aside>
  </div>
  <div class="wrap contact__map">
    <iframe title="Map: Artists at Core Films, Wembley Estate, Sector 49, Gurgaon" src="${SITE.address.embed}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
    <a class="text-link" href="${SITE.address.map}" target="_blank" rel="noopener">Open in Google Maps ${ICONS.arrowUp}</a>
  </div>
</section>`;
}

