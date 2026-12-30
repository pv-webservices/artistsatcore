# Artists at Core Films — website

A static marketing site built with Vite and plain HTML, CSS and JS. Motion uses GSAP ScrollTrigger and Lenis. Every page is pre-rendered to plain HTML at build time, which keeps it SEO-friendly. It is deployed on Vercel (`vercel.json`). The enquiry form uses a form service. The only server code is one Vercel Function behind the admin panel.

The design follows the client's redesign brief: off-white background, black type, one accent (`--accent` in `tokens.css`), large headings, 16:9 stills, and mobile first.

## Commands
```
npm install
npm run dev               # http://localhost:5173 (the form posts to a dev stand-in, no email is sent)
npm run build             # -> dist/  (Vercel runs this on every push to main)
npm run images:optimize   # public/ originals -> static/media/*.webp + src/data/media.json (keeps pictures uploaded in the admin panel)
npm test                  # content rules, page rendering, image processing, login and publishing
npm run admin:user        # makes the settings for an admin login
```

## Sitemap
| Page | Entry |
|---|---|
| Home | `index.html` (film hero, four tiles, latest six films, logo band, Get a quote) |
| Our Work | `our-work/index.html`, with filters All / AI / Non-fiction / Brand Films / Government & Institutional (`?filter=ai` etc.) |
| One page per film | `our-work/<slug>/`, **generated** from the films in `content.json` by `src/build/film-entries.mjs` (git-ignored) |
| Clients | `clients/index.html` (logo wall in four groups) |
| About Us | `about-us/index.html` (founders, team, behind the scenes) |
| Contact | `contact-us/index.html` (form `#enquire`, WhatsApp, map) |

The old URLs (services, AI page, gallery, government and branded-content pages) redirect in `vercel.json`, which also sends `www` to the main address.

## Admin panel
`/admin/` edits the text, pictures, films, logos, links and Google text of every page. The page layouts stay in code.

- Pages are listed on the left. Clicking anything in the preview opens its field.
- Items can be added, reordered and deleted, and most sections can be removed and put back. Undo works for all of it.
- Edits stay in that browser until **Publish**. Publishing makes one commit on GitHub, and the site is then rebuilt and updated.
- **History** opens an earlier version of the content. It goes live only when published.
- If two people edit at once, the second one gets the first one's changes merged in and publishes again.

### Setting it up on Vercel
1. Run `npm run admin:user` and choose an email and password. It prints `ADMIN_USERS` and `SESSION_SECRET`.
2. On GitHub, make a fine-grained personal access token for this repository only, with **Contents: Read and write**. Note its expiry date: publishing stops when it expires.
3. In Vercel, under Settings > Environment Variables, add the variables below, then redeploy.

| Variable | Value |
|---|---|
| `ADMIN_USERS` | From step 1. For more people, join the values with commas |
| `SESSION_SECRET` | From step 1. Changing it signs everyone out |
| `GITHUB_TOKEN` | From step 2 |
| `GITHUB_REPO` | `owner/name` of this repository |
| `GITHUB_BRANCH` | `main` |

To change a password, run step 1 again and replace that person's part of `ADMIN_USERS`.

In `npm run dev` the panel needs only the first two, in `.env.local`. There, Publish writes straight to the project files and commits nothing.

### Hosting on cPanel (Hostingial)
The site also runs on ordinary cPanel hosting. `hosting/cpanel/` holds the `.htaccess` files that do the job of `vercel.json`: change redirects and headers in both places.

**Every change on `main` goes live by itself**, including publishes from the admin panel. `.github/workflows/deploy.yml` builds the site, and `scripts/deploy-cpanel.mjs` uploads the changed files over encrypted FTP. It deletes only files it uploaded itself, so cPanel's own files stay. Follow a run, or start one again, in the **Actions** tab on GitHub.

Setting it up, once:
1. In cPanel > FTP Accounts, add an account with a long generated password. Set **Directory** to exactly `public_html` (cPanel suggests a subfolder) so the login can reach nothing else.
2. On GitHub, under Settings > Secrets and variables > Actions, add two repository secrets: `FTP_USERNAME` (the full name, such as `deploy@artistsatcore.com`) and `FTP_PASSWORD`.

The admin server is not part of this, because that login cannot reach it. When `server/`, `src/build/` or `src/shared/` changed, run `npm run package:cpanel`, unpack `release/admin-api.zip` into `~/admin-api` and press **Restart** in cPanel > Setup Node.js App. To upload the site by hand, unpack the `release/site-*.zip` files inside `public_html`.

The Node.js app uses Node 24, root `admin-api`, URL `api/admin` and startup file `app.cjs`. After a new install press **Run NPM Install**. Its environment variables are the five in the table above.

### Limits
- Vercel accepts uploads up to 4.5 MB, so the panel shrinks larger pictures in the browser first. The web sizes are made on the server.
- Failed logins are limited to 8 in 15 minutes, counted per server instance. Use a long, unique password.
- After the panel is live, pull before working on the code, because each publish is a commit on `main`.

## Where things are
| Path | Purpose |
|---|---|
| `src/data/content.json` | **All content**. Edited by the admin panel |
| `src/data/media.json` | Every picture's sizes and files |
| `src/shared/` | `schema.mjs` lists what can be edited on each page and drives both the forms and the server checks in `validate.mjs` |
| `src/build/{layout,sections,pages,ui}.mjs` | HTML templates, used by the build and by the admin preview |
| `src/admin/`, `admin/index.html` | The admin panel in the browser |
| `api/admin.js`, `server/admin/` | Login, picture processing and publishing |
| `src/styles/` | `tokens.css` (colours, type, spacing), then chrome, components, home, pages |
| `src/js/` | `core` (scroll, header, drawer), `hero` (stills, plus the text-free showreel once supplied), `scroll` (reveals), `media` (film lightbox, inline player, photo lightbox), `ui` (FAQ, filters, select, form) |
| `public/` | The client's **original assets**. They are not deployed |
| `static/` | Deployed as-is: optimized `media/`, robots. The build writes `sitemap.xml` |

To make something new editable, add it to `content.json` and `schema.mjs`, and print it in the template with `ed(path)` so that clicking it in the preview works.

### Common edits in the admin panel
- **A film:** Films > Add a film. Its page, address and sitemap entry are made for you. To show it on the home page, add it under Home > Latest films.
- **The text-free showreel:** upload it to YouTube (unlisted is fine) and paste the link in Home > Opening film and headline > Silent background film.
- **Founder photos:** About Us > Founders > the person > Portrait.
- **A client logo:** Clients > Client logos. To put it in the moving band, add it under Home > Moving client logos.

### Client logos
- The original set is in `public/new material/all_30_logos/transparent_white/`, mapped in `CLIENT_LOGOS` in `scripts/media-sources.mjs`.
- The optimizer and the admin upload both recolour every mark to one ink colour and trim it.
- Logos are sized optically (`--k` in `ui.mjs`), so wide wordmarks and square badges carry the same weight.

## Enquiry form
The form posts to [FormSubmit](https://formsubmit.co), which emails dheeraj@ and copies richa@ (admin panel: Contact details > Where enquiries go).
- **One-time activation:** the first enquiry from a new address makes FormSubmit email dheeraj@ an activation link. Nothing is delivered until it is clicked. Do this once on the beta and again on artistsatcore.com.
- The fields are validated in the browser, and a hidden honeypot field filters bots.
- If a send fails, the page offers a pre-filled email and the phone number instead.

## Waiting on the client
- Final logo files. The header uses the current mark as a placeholder.
- Portraits of Richa Arora and Dheeraj Piplani. Until then the founder cards show the name and bio only.
- A showreel with no text in it for the home hero.
- One line per AI film, and the client for each.
- JioHotstar documentary details.
- Turnaround time for the FAQ.
- Logos for CNBC-TV18 and S M Sehgal Foundation, which are not in the logo pack.
- The exact old URLs of the Government and Branded Content pages. The redirects in `vercel.json` guess at the common slugs.
- A `www` DNS record, and `www.artistsatcore.com` added to the Vercel project's domains.
