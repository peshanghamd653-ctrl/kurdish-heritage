# Kurdish Heritage

A one-page website about Kurdistan, the Kurdish people and their heritage, built for a university competition.
The look is bold and cinematic, with Kurdish identity throughout. Claude Code and ChatGPT both work on this repo: read this file before any change.

## Run

- `npm ci` once, then `npm run dev` and open http://localhost:4321
- To test on a phone on the same network: `npm run dev -- --host`, then open the Network address it prints.
- `npm run build` writes the static site to `dist/`. It must build with no errors before you finish a change.
- Live at https://peshanghamd653-ctrl.github.io/kurdish-heritage/ (GitHub Pages, repository `peshanghamd653-ctrl/kurdish-heritage`). Every push to `main` rebuilds and publishes it (`.github/workflows/pages.yml`), so push only with the owner's go-ahead. Files in `public/` are loaded with the base path (`import.meta.env.BASE_URL`), never a bare `/`.

## Stack

- Astro 7 static site with plain JS and CSS. No UI framework, no Tailwind.
- `three`: the 3D hero. Loads only where WebGL 2 works; the drawn SVG mountains are the fallback.
- `leaflet`: the life maps. Loaded only when a map opens. A life is painted on our own drawn atlas (one canvas, `paintAtlas` in `life-map.js`); the Memory record keeps OpenTopoMap tiles.
- `lenis`: smooth scrolling.
- Fonts are self-hosted with Fontsource: Fraunces, Inter, Noto Naskh Arabic (Sorani), Noto Serif.
- Do not add a dependency when the installed ones or the platform can do the job.

## Where things are

- `src/components/Page.astro`: all page markup. Sections in order: hero, land, moon, time, language, figures, newroz, music, craft, bazaar, table, memory, close. `src/pages/index.astro` (English, `/`), `src/pages/ckb/index.astro` (Sorani, `/ckb/`) and `src/pages/ar/index.astro` (Arabic, `/ar/`) each render it in their language.
- Languages (`src/i18n/`): every text of the page is in `en.js`, with the same keys in `ckb.js` and `ar.js` (the build stops if one is missing or extra: `index.js`). A value starting `html:` holds markup. Texts the scripts write themselves are in `ui.js`, which also lists the languages. In the data files a text is either a plain string or `{ en, ckb, ar }`, read with `tx()`; a missing language falls back to English. Sorani and Arabic pages are right to left: use logical CSS properties (`inset-inline-start`, `padding-inline-end`, `text-align: start`) or a `html[dir="rtl"]` rule, never only `left`/`right`. A browser set to Sorani or Arabic is sent to that page on its first visit; the switcher's choice is remembered.
- `src/styles/site.css`: all page styles. Design tokens are in `:root` at the top. Base styles that work everywhere come first; scroll-driven animations come later, inside `@media (prefers-reduced-motion: no-preference)` and `@supports (animation-timeline: view())`.
- `src/styles/life-map.css`: the life map dialog and its entry buttons.
- `src/scripts/site.js`: page behaviour (smooth scroll, the figures gallery, songs, section rail).
- `src/scripts/hero3d.js`: the 3D Zagros hero: camera flight, sunrise light, render loop. `zagros-terrain.js` draws the land, `zagros-places.js` the life on it (village and town lights, Hewraman-style houses, hearth smoke, Newroz fires, place names, clouds), `zagros-cities.js` the nineteen cities, in all four parts of Kurdistan, on their real streets (street lights, houses along the streets, the Citadel of Hewlêr), `zagros-sun.js` the sun, `zagros-detail.js` the flag and the lighting code they all share.
- `public/terrain/zagros.webp`: the hero's real elevation (SRTM-based AWS Terrain Tiles), lon 41.95–46.4 E, lat 35.0–37.45 N, with lakes and rivers traced from it. Rebuild with `python3 tools/heightmap.py <tile cache dir> public/terrain/zagros.webp` (needs numpy and Pillow; downloads about 9 MB once, takes about 4 minutes).
- `tools/area.py`: the area the tools build for (lon 41.95–46.4 E, lat 35.0–37.45 N) and the helpers they share (Web Mercator, the hero's world units, line simplifying). `src/scripts/zagros-terrain.js` holds the same area for the 3D hero: keep the two in step. The life maps read it from `public/atlas/atlas.json`.
- `public/atlas/`: the life maps' drawn atlas: `atlas.json` (land, lakes, rivers, mountain ranges from Natural Earth, public domain) and `relief.webp` (the Zagros from `public/terrain/zagros.webp`). Rebuild with `python3 tools/atlas.py <cache dir> public/atlas` (needs numpy and Pillow; downloads about 7.6 MB once).
- `public/terrain/cities.bin` and `src/data/zagros-cities.json`: the cities' streets, the main roads and the citadel outline, from OpenStreetMap. Rebuild with `python3 tools/cities.py public/terrain/cities.bin src/data/zagros-cities.json [Overpass URL]` (downloads about 70 MB once; the public Overpass servers are often busy, so pass a mirror).
- `src/data/zagros-places.json`: the hero's towns, villages, named peaks and lakes, from OpenStreetMap (© OpenStreetMap contributors, Open Database License; credited in the footer). Rebuild with `python3 tools/places.py src/data/zagros-places.json`.
- `src/scripts/life-map.js`: the map dialog: the figures' life maps, played as a film (a title card, a 21-ray sun travelling the route, each chapter as a caption, a closing card; "Read the story" brings back the full panel; with reduced motion, the panel only), and the Memory chapter's record (kind `memory`: the quiet panel, never the film). Each story has its own link, its key as the address's hash (`/#khani`, `/ckb/#anfal`). On the map you can drag the sun along the route (or move the timeline), tap any stop, open a chapter's picture from its print, and follow a related life from its second sun (`meet` in `LINKS`). Each chapter's symbol (by its `type`: `ART_OF` in `life-map.js`) draws itself at its place, a storyboard of every chapter runs above the timeline, the age is shown as 'about' (worked out from the birth year), a journey under the pointer shows from where to where and when, and a related life's path can be shown beside this one. The map lives: the waterline breathes, the rivers flow, clouds drift, the places reached glow (all still with reduced or paused motion). The page behind a fully open map is hidden and the hero and embers rest, for smooth flights.
- `src/data/figures.js`: the figures in the "Navdar" gallery (a timeline rail of names and one featured figure).
- `src/data/life-stories.js`: places, dates, certainty and sources for each life map, and `LINKS`: related lives, pairs of figures whose stories meet, each with a sourced reason (shown in the panel and on the film's closing card). Its archive pictures are in `public/media/`, all freely licensed and credited in their captions.
- `src/data/memory-stories.js`: the record of Anfal and Halabja: chapters, places, transfers and sources (rules at the top of the file). Its pictures are in `public/memory/`, all freely licensed and credited.
- `src/assets/photos/`: photos, served through Astro `<Picture>` as AVIF with WebP fallback.
- `public/songs/`: empty slot for songs; see its README.
- `src/assets/figures/`: figure portraits (sized by Astro at build); see its README.

## Rules

1. **History must be accurate.** Never invent dates, birthplaces, events, routes, quotations, achievements or names. Every life-map fact has a source in `life-stories.js`; uncertain facts are marked `approximate` or `disputed` with a note. If a fact cannot be verified, leave it out and say so.
2. **Keep the design system.** Use the tokens in `:root` (`--bg`, `--cream`, `--gold`, `--red`, `--green`, `--serif`, `--sans`, `--ease`, `--gut`). Kurdish motifs stay: flag colours, kilim patterns, and the sun with exactly 21 rays (`<svg data-sun>`, drawn by `site.js`). No generic card grids or template look.
3. **Every effect has a fallback.** With reduced motion, or in a browser without scroll-driven animations, all content must still show and work.
4. **Accessibility.** Everything works by keyboard. Photos have alt text. Sorani text has `lang="ckb" dir="rtl"`.
7. **No Kurdish Latin alphabet on the site, for now** (no ê, î, û, ç, ş spellings). Places and Kurdish words are Sorani as it is said, in plain English letters (Hawler, Slemani, Nishtiman, Newroz piroz bet), with `lang="ckb-Latn"`; people and titles of works use their common English spelling (Ahmad Khani, Mem and Zin). Sorani script stays. Source citations keep their published titles. The only exception is the Hawar (1932) timeline entry's picture of the alphabet's letters.
5. **Small, focused changes.** Do not rebuild, restructure or restyle sections the task does not touch. Do not break what works.
6. **Sensitive history.** The Memory chapter opens a record of Anfal and Halabja (`src/data/memory-stories.js`). It must stay non-graphic and respectful, and use verified sources only: no images of the dead, no description of wounds, and never a victim's name unless it comes from a reliable published list the owner approves.

## Two AIs, one repo

- Before you start, `git status` must be clean. If it is not, stop and ask the owner.
- After a change: run `npm run build`, then commit with a message that says what changed.
- Never edit while the other assistant is in the middle of a task.

## Still to fill in (by the owner)

- `[Your name]` and the missing photographer credits in the footer of `src/pages/index.astro`.
- Songs: list them in `SONGS` in `src/scripts/site.js` and put the files in `public/songs/`.
- Review the Sorani and Arabic drafts (`src/i18n/ckb.js`, `src/i18n/ar.js`, the `ckb`/`ar` texts in `src/data/`): they were written by AI.
- Portraits: authentic likenesses; where none exists, a later painting or statue marked `portraitKind: 'interpretation'` (labelled on screen). Never AI-generated faces. Put the file in `src/assets/figures/` and set `portrait`, `portraitAlt`, `portraitCredit` and `portraitSource` on the figure in `src/data/figures.js`.
