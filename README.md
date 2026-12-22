# Artists at Core Films — website

A static marketing site built with Vite and plain HTML, CSS and JS. Motion uses GSAP ScrollTrigger and Lenis. Every page is pre-rendered to plain HTML at build time, which keeps it SEO-friendly. It is deployed on Vercel (`vercel.json`), and the enquiry form uses a form service, so there is no server code.

The design follows the client's redesign brief: off-white background, black type, one accent (`--accent` in `tokens.css`), large headings, 16:9 stills, and mobile first.

## Commands
```
npm install
npm run dev               # http://localhost:5173 (the form posts to a dev stand-in, no email is sent)
npm run build             # -> dist/  (Vercel runs this on every push to main)
npm run images:optimize   # public/ originals -> static/media/*.webp + src/data/media.json
```

## Sitemap
| Page | Entry |
|---|---|
| Home | `index.html` (film hero, four tiles, latest six films, logo band, Get a quote) |
| Our Work | `our-work/index.html`, with filters All / AI / Non-fiction / Brand Films / Government & Institutional (`?filter=ai` etc.) |
| One page per film | `our-work/<slug>/`, **generated** from `FILMS` by `src/build/film-entries.mjs` (git-ignored) |
| Clients | `clients/index.html` (logo wall in four groups) |
| About Us | `about-us/index.html` (founders, team, behind the scenes) |
| Contact | `contact-us/index.html` (form `#enquire`, WhatsApp, map) |

The old URLs (services, AI page, gallery, government and branded-content pages) redirect in `vercel.json`, which also sends `www` to the main address.

## Where to edit things
| Path | Purpose |
|---|---|
| `src/build/site-data.mjs` | **All content**: contacts, films (`FILMS`), home tiles, AI copy, client groups, About copy, founders, FAQs |
| `src/build/{layout,sections,pages,ui}.mjs` | HTML templates. They fill the `<!--@marker-->` slots in the page entries |
| `src/styles/` | `tokens.css` (colours, type, spacing), then chrome, components, home, pages |
| `src/js/` | `core` (scroll, header, drawer), `hero` (stills, plus the text-free showreel once supplied), `scroll` (reveals), `media` (film lightbox, inline player, photo lightbox), `ui` (FAQ, filters, select, form) |
| `public/` | The client's **original assets**. They are not deployed |
| `static/` | Deployed as-is: optimized `media/`, robots, sitemap |

### Adding a film
1. Add an entry to `FILM_LIST` in `site-data.mjs` (slug, YouTube id, title, client, format, duration, year, uploaded, group, cats). `uploaded` is the YouTube upload date, used by the Google video markup.
2. Put the 1920x1080 cover next to the others in `public/new material/23-12-2026 Content & doc/` as `<slug>.jpg.jpeg`, add the slug to `FILM_COVERS` in `scripts/media-sources.mjs`, and run `npm run images:optimize`.
3. Add the film's URL to `static/sitemap.xml`.

### Adding the text-free showreel
Upload it to YouTube (unlisted is fine) and set its id as `SITE.showreel.background` in `site-data.mjs`. It then autoplays muted behind the headline. "Watch with sound" keeps playing the original.

### Adding founder photos
Add the files to `public/`, list them in `ABOUT_PHOTOS` in `scripts/media-sources.mjs`, run `npm run images:optimize`, and set `photo` in `FOUNDERS`.

### Client logos
- The sources are in `public/new material/all_30_logos/transparent_white/`, mapped in `CLIENT_LOGOS` in `scripts/media-sources.mjs`.
- The optimizer recolours every mark to one ink colour and trims it.
- Logos are sized optically (`--k` in `ui.mjs`), so wide wordmarks and square badges carry the same weight.

## Enquiry form
The form posts to [FormSubmit](https://formsubmit.co), which emails dheeraj@ and copies richa@ (`SITE.enquiry` in `site-data.mjs`).
- **One-time activation:** the first enquiry from a new address makes FormSubmit email dheeraj@ an activation link. Nothing is delivered until it is clicked. Do this once on the beta and again on artistsatcore.com.
- The fields are validated in the browser, and a hidden honeypot field filters bots.
- If a send fails, the page offers a pre-filled email and the phone number instead.

## Waiting on the client
- Final logo files. The header uses the current mark as a placeholder.
- Portraits of Richa Arora and Dheeraj Piplani. Until then the founder cards show the name and bio only.
- A showreel with no text in it for the home hero.
- One line per AI film, and the client for each. These are `TODO(client)` in `FILMS`.
- JioHotstar documentary details.
- Turnaround time for the FAQ, marked `TODO(client)` in `FAQS`.
- Logos for CNBC-TV18 and S M Sehgal Foundation, which are not in the logo pack.
- The exact old URLs of the Government and Branded Content pages. The redirects in `vercel.json` guess at the common slugs.
- A `www` DNS record, and `www.artistsatcore.com` added to the Vercel project's domains.
