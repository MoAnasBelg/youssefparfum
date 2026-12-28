# ITTAR | Attar Store

An animated, photo-led perfume store for six attars from Kannauj, India: rain-on-glass hero, bottles that pour their colour, ingredient physics, a scroll-through "MITTI" film, and a full shop page set (shop, categories, product pages, bag, coupons, checkout, thank-you, order tracking, wishlist, compare, account, journal, stores, FAQs, contact, privacy, search, coming soon, 404). Plain HTML, CSS and JavaScript with hash routes; all shop state lives in the browser (localStorage), nothing is sent anywhere.

Live demo: https://demo.uichemy.com/ittar/

## Folder

| Path | What it is |
|-|-|
| `index.html`, `css/`, `js/` | The source, loaded file by file. Open this to read or change the site. |
| `assets/img/` | WebP photos (AI-generated for this project) including the two hero posters. |
| `assets/video/splash.mp4` | Rain film for the MITTI letters (Pexels licence). |
| `assets/fonts/` | Fraunces and Figtree, self-hosted WOFF2 (SIL Open Font License, `LICENSE-OFL.txt`). |
| `assets/vendor/`, `assets/notes/matter.min.js` | GSAP 3.12.5 + ScrollTrigger, Lenis 1.1.13, matter.js 0.19. |
| `dist/` | `ittar-app.js` (every script in load order, app files minified, each in its own scope), `ittar.css` (every stylesheet in order, minified, font URLs as `{{FONT:file}}` tokens) and `manifest.json` (SHA-256). Built by `tools/build-dist.mjs`. |
| `wp/` | WordPress build: `build.mjs` creates one native UiChemy page on your site, `verify.mjs` checks it logged out, plus the page templates. See the WordPress prompt. |
| `tools/serve.mjs` | Small static server with video range support. |

## Run locally

    node tools/serve.mjs "$PWD" 8820

Open http://localhost:8820/ (`?nointro` skips the opening loader, `?intro` replays it, `?popup` forces the newsletter popup). Do not open `index.html` with `file://`.

## Rebuild dist/ after changing the source

    npm install
    node tools/build-dist.mjs

## Speed techniques kept in this build

- Hero rain-on-glass (WebGL2) starts on the visitor's first pointer move, touch, wheel or key press, behind a WebP still of its own first frame (landscape and portrait), which fades up from black like the shader intro. Reduced-motion visitors get the CSS still version.
- The rain film loads half a screen before its section; that section and the bottle-row liquid set up their WebGL only when scrolled near.
- The opening loader shows its ITTAR word from its first frame.
- WebP photos with width/height, lazy loading below the first screen, preloaded fonts, one stylesheet and one script in the WordPress build.

## Fictional vs real

Brand, prices, batches, people, addresses and phone numbers are fictional. Kannauj attar methods (copper deg, bamboo chonga, bhapka receiver, sandalwood base, mitti from baked clay, leather kuppi) are real. Links to outside sites are `#`.
