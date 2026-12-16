# Sample Bank web mock-up

A static website for the Sample Bank demo, with responsive public and signed-in pages. It has two parts:

- **Presentation site** (anonymous): `site/index.html`, `site/products.html`, `site/login.html`
- **Services site** (after a demo login): `site/app/home.html`, `site/app/transfer.html`, `site/app/offers.html`, `site/app/account.html`

Shared files live in `site/assets/`:

- `brand.css`: shared layout, typography and theme
- `img/`: locally hosted WebP campaign photography generated for this demo and the SVG brand mark
- `data.js`: demo customers, seed transactions, offers and icons
- `meiro.js`: Meiro Web SDK setup, identity reset, login and logout events
- `app.js`: rendering for the services site
- `site.js`: small helpers for the presentation pages

## Meiro Web SDK

`site/assets/meiro.js` connects the site to the Sample Bank CDP instance:

- Base URL: `https://ikigai.eu2.pipes.meiro.io`
- Collection endpoint: `/collect/web-sdk` (the Web SDK source on the instance)
- SDK script: `/mpt.js`

Events sent: `screen_view` (same name as the mobile app), `login`, `logout`, `transfer_completed`, `offer_clicked`, `assistant_opened`. Web Banners show only when they are enabled in Pipes for this source.

Before the events are mapped, the custom event names must exist on the Web SDK source in Pipes. Check this before relying on the data.

## Run locally

Open `site/index.html` in a browser, or serve the folder:

```bash
cd site && python3 -m http.server 8080
```

Then open http://localhost:8080.

## Deploy to Netlify from GitHub

1. Push this folder to a GitHub repository.
2. In Netlify, choose **Add new site → Import an existing project** and select the repository.
3. Netlify reads `netlify.toml`. The publish folder is `site`, and there is no build command.
4. Deploy. The presentation site is at the root, and the services site is at `/app/home.html`.

The demo logins are fictional. The site does not collect real personal data.

## Maria on the web

`site/assets/maria.js` is the web version of Maria, with the same rules and answers as the mobile app. Logged-in visitors get personal answers from the Maria assistant-context profile, found with the Web SDK `mpt_user_id_js` cookie as `user_id`. Anonymous visitors get general answers and no profile lookup.

The profile lookup needs the `user_id` identifier on the "Sample Bank · Maria Assistant" Profile API endpoint in Pipes. Until that change is approved, Maria answers generally and says so.
