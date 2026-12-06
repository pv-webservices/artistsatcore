# Artists at Core Films — website

A static marketing site built with Vite and plain HTML, CSS and JS. Motion uses GSAP ScrollTrigger and Lenis. Every page is pre-rendered to plain HTML at build time, which keeps it SEO-friendly. The site runs on any Apache/LiteSpeed host (e.g. Hostinger), and the enquiry form uses PHP.

The design follows the client's redesign brief: off-white background, black type, one accent (`--accent` in `tokens.css`), large headings, 16:9 stills, and mobile first.

## Commands
```
npm install
npm run dev               # http://localhost:5173 (the form posts to a dev mock)
npm run build             # -> dist/  (upload the contents of dist/ to public_html)
npm run images:optimize   # public/ originals -> static/media/*.webp + src/data/media.json
```

## Sitemap
| Page | Entry |
|---|---|
| Home | `index.html` (showreel hero, four tiles, latest six films, logo band, Get a quote) |
| Our Work | `our-work/index.html`, with filters All / AI / Non-fiction / Brand Films / Government & Institutional (`?filter=ai` etc.) |
| One page per film | `our-work/<slug>/`, **generated** from `FILMS` by `src/build/film-entries.mjs` (git-ignored) |
| Clients | `clients/index.html` (logo wall in four groups) |
| About Us | `about-us/index.html` (founders, team, behind the scenes) |
| Contact | `contact-us/index.html` (form `#enquire`, WhatsApp, map) |

The old URLs (services, AI page, gallery, government and branded-content pages) 301-redirect in `static/.htaccess`.

## Where to edit things
| Path | Purpose |
|---|---|
| `src/build/site-data.mjs` | **All content**: contacts, films (`FILMS`), home tiles, AI copy, client groups, About copy, founders, FAQs |
| `src/build/{layout,sections,pages,ui}.mjs` | HTML templates. They fill the `<!--@marker-->` slots in the page entries |
| `src/styles/` | `tokens.css` (colours, type, spacing), then chrome, components, home, pages |
| `src/js/` | `core` (scroll, header, drawer), `hero` (YouTube showreel + stills), `scroll` (reveals), `media` (film lightbox, inline player, photo lightbox), `ui` (FAQ, filters, select, form) |
| `public/` | The client's **original assets**. They are not deployed |
| `static/` | Deployed as-is: optimized `media/`, `api/contact.php`, `.htaccess`, robots, sitemap |

### Adding a film
1. Add an entry to `FILMS` in `site-data.mjs` (slug, YouTube id, title, client, format, duration, year, group, cats).
2. For the still, save the YouTube thumbnail as `public/yt/<id>.jpg` (`https://i.ytimg.com/vi/<id>/maxresdefault.jpg`), list it in `YT_STILLS` in `scripts/media-sources.mjs`, and run `npm run images:optimize`.
3. Add the film's URL to `static/sitemap.xml`.

### Client logos
- The sources are in `public/new material/all_30_logos/transparent_white/`, mapped in `CLIENT_LOGOS` in `scripts/media-sources.mjs`.
- The optimizer recolours every mark to one ink colour and trims it.
- Logos are sized optically (`--k` in `ui.mjs`), so wide wordmarks and square badges carry the same weight.

## Enquiry form
`static/api/contact.php` takes a JSON POST, then:
- validates the fields (name, email, what are you making, message; company, phone and timeline are optional) and checks a honeypot field
- checks that the request comes from the site's own origin
- allows 5 submissions per IP per hour
- sends the enquiry with `mail()` to dheeraj@ and richa@

You can override the recipients with the `AAC_MAIL_TO` and `AAC_MAIL_FROM` env vars. If the mail send fails, the page offers a pre-filled email and the phone number instead.

## Waiting on the client
- Final logo files. The header uses the current mark as a placeholder.
- Portraits of Richa Arora and Dheeraj Piplani. Until then the founder panels show initials.
- One line per AI film, and the client for each. These are `TODO(client)` in `FILMS`.
- Year for the two AMFI films, Samarth Geeta Rao and Sumarty.
- JioHotstar documentary details.
- Turnaround time for the FAQ, marked `TODO(client)` in `FAQS`.
- Logos for CNBC-TV18 and S M Sehgal Foundation, which are not in the logo pack.
- The exact old URLs of the Government and Branded Content pages. The redirects in `.htaccess` guess at the common slugs.
- The sender address `website@artistsatcore.com` must be allowed to send mail on the host (SPF).
