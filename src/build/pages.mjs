/** Sections that belong to a single page, including the generated per-film pages. */
import { C, SITE, FILMS, filmBySlug, makingOptions } from './site-data.mjs';
import { img, largest, shareImage, esc, ed, rich, pad, ICONS, btn, heading, eyebrow } from './ui.mjs';
import { filmCard, filmHref, logoItem, ytHref, quoteBand } from './sections.mjs';
import { head, socialLinks } from './layout.mjs';

/* ---------- Our Work ---------- */
function aiStudio() {
  const ai = C.work.ai;
  if (ai.hidden) return '';
  return `<div class="aistudio" data-ai-panel>
    <div class="aistudio__head">
      ${eyebrow(ai.eyebrow, 'work.ai.eyebrow')}
      ${heading(ai.title, { cls: 'h2 aistudio__title', edit: 'work.ai.title' })}
    </div>
    <div class="aistudio__cols">
      <div data-reveal${ed('work.ai.make')}><h3 class="aistudio__h">${esc(ai.makeTitle)}</h3><ul class="aistudio__list">${ai.make.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>
      <div data-reveal${ed('work.ai.steps')}><h3 class="aistudio__h">${esc(ai.stepsTitle)}</h3><ol class="aistudio__steps">${ai.steps.map((s, i) => `<li><span>${pad(i + 1)}</span>${esc(s)}</li>`).join('')}</ol></div>
    </div>
  </div>`;
}

export function workGrid() {
  const filters = [{ key: 'all', label: C.work.all }, ...C.work.filters];
  const groups = C.work.groups.map((g, gi) => {
    const films = FILMS.filter((f) => f.group === g.key);
    if (!films.length) return '';
    return `<div class="wgroup" data-wgroup="${esc(g.key)}">
      <h2 class="wgroup__h"${ed(`work.groups.${gi}`)}><span>${esc(g.title)}</span><small data-wgroup-count>${films.length}</small></h2>
      <div class="work__grid">${films.map((f) => filmCard(f, { group: g.key })).join('')}</div>
    </div>`;
  }).join('');
  return `<section class="work" id="work" aria-label="Films">
  <div class="filterbar" data-filterbar>
    <div class="wrap">
      <div class="filters" role="toolbar" aria-label="Filter films" data-filters${ed('work.filters')}>${filters.map(
        (f, i) => `<button type="button" class="filter${i === 0 ? ' is-active' : ''}" data-filter="${esc(f.key)}" aria-pressed="${i === 0}">${esc(f.label)}</button>`,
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
/** "22:02" -> "PT22M2S", "1:02:03" -> "PT1H2M3S" */
const isoDuration = (d) => {
  const [s, m, h] = d.split(':').map(Number).reverse();
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s ? `${s}S` : ''}`;
};

/** Lets the film appear in Google's video results. */
const videoLd = (f) => ({
  '@context': 'https://schema.org',
  '@type': 'VideoObject',
  name: f.title,
  description: f.story,
  thumbnailUrl: [SITE.url + shareImage(f.img)],
  uploadDate: f.uploaded,
  ...(f.duration ? { duration: isoDuration(f.duration) } : {}),
  embedUrl: `https://www.youtube.com/embed/${f.id}`,
  url: SITE.url + filmHref(f),
  publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
});

export function filmHead({ slug }) {
  const f = filmBySlug(slug);
  return head({
    title: `${f.title} · ${f.client} | ${SITE.name}`,
    desc: `${f.story} ${f.format} by ${SITE.name} for ${f.client}.`.slice(0, 300),
    path: filmHref(f),
    image: shareImage(f.img),
    ld: videoLd(f),
  });
}

export function filmPage({ slug }) {
  const f = filmBySlug(slug);
  const L = SITE.labels;
  const edit = (key) => ed(`films.${f.index}.${key}`);
  const facts = [
    [L.factClient, f.client, 'client'],
    [L.factRole, f.role, 'role'],
    [L.factFormat, f.format, 'format'],
    [L.factLength, f.duration, 'duration'],
    [L.factYear, f.year, 'year'],
    [L.factPlace, f.place, 'place'],
  ].filter(([, v]) => v);
  const pool = FILMS.filter((o) => o.slug !== f.slug);
  const related = [...pool.filter((o) => o.group === f.group), ...pool.filter((o) => o.group !== f.group)].slice(0, 3);
  return `<article class="film" data-film>
  <header class="wrap film__head">
    <nav class="crumbs" aria-label="Breadcrumb" data-reveal><a href="/">Home</a><span aria-hidden="true">/</span><a href="/our-work/">Our Work</a><span aria-hidden="true">/</span><span aria-current="page">${esc(f.title)}</span></nav>
    ${eyebrow([f.format, f.year].filter(Boolean).join(' · '), `films.${f.index}.format`)}
    <h1 class="h1 film__title" data-reveal${edit('title')}>${esc(f.title)}</h1>
    <p class="lead film__story" data-reveal${edit('story')}>${esc(f.story)}</p>
  </header>
  <div class="wrap">
    <div class="player" data-player data-id="${esc(f.id)}"${f.start ? ` data-start="${f.start}"` : ''} data-title="${esc(f.title)}"${edit('img')}>
      ${img(f.img, { alt: `Cover of ${f.title}`, sizes: '(max-width: 1680px) 100vw, 1600px', eager: true, priority: true, pos: f.pos || '' })}
      <button class="player__btn" type="button" data-player-play aria-label="Play ${esc(f.title)}"><span>${ICONS.play}</span>${esc(L.playFilm)}${f.duration ? ` · ${esc(f.duration)}` : ''}</button>
    </div>
  </div>
  <div class="wrap film__facts">
    <dl>${facts.map(([k, v, key]) => `<div${edit(key)}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <div class="film__links">
      ${btn(L.allWork, '/our-work/', { variant: 'outline', icon: 'arrow' })}
      <a class="text-link" href="${ytHref(f)}" target="_blank" rel="noopener">${esc(L.watchYoutube)} ${ICONS.arrowUp}</a>
    </div>
  </div>
</article>${related.length ? `
<section class="section section--line related" aria-labelledby="rel-h">
  <div class="wrap">
    <div class="sec-head">${heading(L.moreFilms, { id: 'rel-h' })}</div>
    <div class="work__grid">${related.map((r) => filmCard(r)).join('')}</div>
  </div>
</section>` : ''}
${quoteBand()}`;
}

/* ---------- Clients ---------- */
export function clientWall() {
  return `<section class="clients section" aria-label="Client logos">
  <div class="wrap">${C.clients.groups.filter((g) => g.logos.length).map(
    (g, i) => `<div class="cgroup" data-reveal>
      <h2 class="cgroup__h"${ed(`clients.groups.${C.clients.groups.indexOf(g)}.title`)}><span>${pad(i + 1)}</span>${esc(g.title)}</h2>
      <ul class="logos">${g.logos.map((l, n) => logoItem(l, `clients.groups.${C.clients.groups.indexOf(g)}.logos.${n}`)).join('')}</ul>
    </div>`,
  ).join('')}</div>
</section>`;
}

/* ---------- About Us ---------- */
export function aboutIntro() {
  const { hidden, body, img: photo, alt } = C.about.intro;
  if (hidden) return '';
  return `<section class="about section" aria-label="Who we are">
  <div class="wrap about__grid">
    <p class="about__body" data-reveal${ed('about.intro.body')}>${rich(body)}</p>
    ${photo ? `<figure class="about__media" data-reveal${ed('about.intro.img')}>${img(photo, { alt, sizes: '(max-width: 900px) 92vw, 46vw' })}</figure>` : ''}
  </div>
</section>`;
}

export function founders() {
  const { hidden, title, items, together } = C.about.founders;
  if (hidden || !items.length) return '';
  const edit = (i, key) => ed(`about.founders.items.${i}.${key}`);
  const card = (p, i) => `<li class="founder" data-reveal>
    ${p.photo ? `<div class="founder__portrait"${edit(i, 'photo')}>${img(p.photo, { alt: `Portrait of ${p.name}`, sizes: '(max-width: 700px) 92vw, 46vw' })}</div>` : ''}
    <h3 class="founder__name"${edit(i, 'name')}>${esc(p.name)}</h3>
    <p class="founder__role"${edit(i, 'role')}>${esc(p.role)}</p>
    <p class="founder__bio"${edit(i, 'bio')}>${rich(p.bio)}</p>
    ${p.email ? `<a class="founder__mail" href="mailto:${esc(p.email)}"${edit(i, 'email')}>${esc(p.email)}</a>` : ''}
  </li>`;
  return `<section class="founders section section--line" aria-labelledby="fo-h">
  <div class="wrap">
    <div class="sec-head">${heading(title, { id: 'fo-h', edit: 'about.founders.title' })}</div>
    <ul class="founders__grid">${items.map(card).join('')}</ul>
    ${together ? `<p class="founders__together" data-reveal${ed('about.founders.together')}>${rich(together)}</p>` : ''}
  </div>
</section>`;
}

export function team() {
  const { hidden, title, aside, photos } = C.about.team;
  if (hidden || !photos.length) return '';
  return `<section class="team section section--line" aria-labelledby="team-h">
  <div class="wrap">
    <div class="sec-head">
      ${heading(title, { id: 'team-h', edit: 'about.team.title' })}
      ${aside ? `<p class="sec-head__aside" data-reveal${ed('about.team.aside')}>${rich(aside)}</p>` : ''}
    </div>
    <ul class="team__grid">${photos.map((p, i) => `<li data-reveal${ed(`about.team.photos.${i}`)}>${img(p.img, { alt: p.alt, sizes: '(max-width: 700px) 92vw, 31vw' })}</li>`).join('')}</ul>
  </div>
</section>`;
}

export function btsGrid() {
  const { hidden, title, aside, photos: list } = C.about.bts;
  if (hidden || !list.length) return '';
  return `<section class="bts section section--line" id="behind-the-scenes" aria-labelledby="bts-h">
  <div class="wrap">
    <div class="sec-head">
      ${heading(title, { id: 'bts-h', edit: 'about.bts.title' })}
      ${aside ? `<p class="sec-head__aside" data-reveal${ed('about.bts.aside')}>${rich(aside)}</p>` : ''}
    </div>
    <div class="bts__grid" data-gallery>${list
      .map(
        (p, i) => `<a class="bts__item"${ed(`about.bts.photos.${i}`)} href="${largest(p.img)}" data-lb-index="${i}" aria-label="Open photo ${i + 1} of ${list.length}">${img(p.img, {
          alt: p.alt || `Behind the scenes with ${SITE.name}, photo ${i + 1}`,
          sizes: '(max-width: 600px) 46vw, (max-width: 1100px) 31vw, 25vw',
        })}</a>`,
      )
      .join('')}</div>
  </div>
</section>`;
}

/* ---------- Contact ---------- */
function timelineSelect() {
  const F = C.contact.form;
  if (!F.timelines.length) return '';
  return `<div class="field field--select" data-select>
    <label class="field__label" id="tl-label">${esc(F.timeline)}</label>
    <input type="hidden" name="timeline" value="" data-select-input>
    <button type="button" class="select__btn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="tl-label tl-value" data-select-btn>
      <span id="tl-value" class="select__value is-placeholder" data-select-value>${esc(F.timelinePlaceholder)}</span>
      <span class="select__chev">${ICONS.chevron}</span>
    </button>
    <ul class="select__list" role="listbox" tabindex="-1" aria-labelledby="tl-label" data-select-list hidden>${F.timelines.map(
      (t, i) => `<li role="option" id="tl-${i}" data-value="${esc(t)}" aria-selected="false"><span>${esc(t)}</span><span class="select__tick">✓</span></li>`,
    ).join('')}</ul>
  </div>`;
}

export function contactBlock() {
  const F = C.contact.form;
  const L = SITE.labels;
  const { to, cc } = SITE.enquiry;
  const info = (title, edit, body) => `<div class="info"${ed(edit)}><h2 class="info__h">${esc(title)}</h2>${body}</div>`;
  const pipe = '<span aria-hidden="true"> | </span>';
  const phone = SITE.phones[0];
  const blocks = [
    info(L.studio, 'settings.address', `<a href="${SITE.address.map}" target="_blank" rel="noopener">${esc(SITE.address.full)}</a>`),
    SITE.phones.length ? info(L.call, 'settings.phones', `<p>${SITE.phones.map((p) => `<a href="${p.href}">${esc(p.label)}</a>`).join(pipe)}</p>`) : '',
    SITE.emails.length ? info(L.email, 'settings.emails', `<p>${SITE.emails.map((e) => `<a href="mailto:${esc(e)}">${esc(e)}</a>`).join(pipe)}</p>`) : '',
    SITE.social.length ? info(L.follow, 'settings.social', socialLinks()) : '',
  ].filter(Boolean);
  const mapBlock = C.contact.map.hidden ? '' : `
  <div class="wrap contact__map"${ed('settings.address')}>
    <iframe title="Map: ${esc(SITE.name)}, ${esc(SITE.address.full)}" src="${SITE.address.embed}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
    <a class="text-link" href="${SITE.address.map}" target="_blank" rel="noopener">${esc(L.openMap)} ${ICONS.arrowUp}</a>
  </div>`;
  return `<section class="contact section" id="enquire" aria-label="Enquiry form and contact details">
  <div class="wrap contact__grid">
    <form class="form" action="https://formsubmit.co/${esc(to)}" data-endpoint="https://formsubmit.co/ajax/${esc(to)}" data-to="${esc(to)}" data-phone="${esc(phone?.label || '')}" data-success="${esc(F.success)}" method="post" novalidate data-form>
      ${cc ? `<input type="hidden" name="_cc" value="${esc(cc)}">` : ''}
      <input type="hidden" name="_subject" value="New enquiry from the website">
      <input type="hidden" name="_template" value="table">
      <div class="form__grid">
        <div class="field"><label class="field__label" for="f-name"${ed('contact.form.name')}>${esc(F.name)} *</label><input id="f-name" name="name" type="text" autocomplete="name" required maxlength="100"><p class="field__err" aria-live="polite"></p></div>
        <div class="field"><label class="field__label" for="f-company"${ed('contact.form.company')}>${esc(F.company)}</label><input id="f-company" name="company" type="text" autocomplete="organization" maxlength="120"></div>
        <div class="field"><label class="field__label" for="f-email"${ed('contact.form.email')}>${esc(F.email)} *</label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="150"><p class="field__err" aria-live="polite"></p></div>
        <div class="field"><label class="field__label" for="f-phone"${ed('contact.form.phone')}>${esc(F.phone)}</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="20"><p class="field__err" aria-live="polite"></p></div>
        <fieldset class="field field--full field--choice" data-choice>
          <legend class="field__label"${ed('contact.form.making')}>${esc(F.making)} *</legend>
          <div class="choices">${makingOptions().map(
            (m) => `<label class="choice"><input type="radio" name="making" value="${esc(m.value)}" required><span>${esc(m.label)}</span></label>`,
          ).join('')}</div>
          <p class="field__err" aria-live="polite"></p>
        </fieldset>
        ${timelineSelect()}
        <div class="field field--full"><label class="field__label" for="f-msg"${ed('contact.form.message')}>${esc(F.message)} *</label><textarea id="f-msg" name="message" rows="5" required maxlength="3000" placeholder="${esc(F.messagePlaceholder)}"></textarea><p class="field__err" aria-live="polite"></p></div>
        <div class="hp" aria-hidden="true"><label for="f-honey">Leave this empty</label><input id="f-honey" name="_honey" type="text" tabindex="-1" autocomplete="off"></div>
      </div>
      <div class="form__foot">
        <button class="btn btn--accent" type="submit" data-submit><span class="btn__label">${esc(F.button)}</span><span class="btn__icon">${ICONS.arrowUp}</span></button>
        <p class="form__note"${ed('contact.form.note')}>${esc(F.note)}</p>
      </div>
      <div class="form__status" role="status" aria-live="polite" data-form-status></div>
    </form>
    <aside class="contact__info" aria-label="Contact details">
      <a class="wa-card" href="${SITE.whatsappHref}" target="_blank" rel="noopener"${ed('settings.whatsapp')}><span class="wa-card__icon">${ICONS.whatsapp}</span><span><b>${esc(L.whatsapp)}</b><small>${esc(SITE.whatsapp.number)}</small></span>${ICONS.arrowUp}</a>
      ${blocks.join('\n      ')}
    </aside>
  </div>${mapBlock}
</section>`;
}

