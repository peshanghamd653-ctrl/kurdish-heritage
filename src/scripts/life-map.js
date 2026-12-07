/* Life map: a figure's life told as places on a map, chapters in a panel and a year timeline.
 * Opened from the figures gallery (any [data-story] element). Content: src/data/life-stories.js.
 * The same dialog tells the Memory chapter's records (kind 'memory', src/data/memory-stories.js), opened from
 * [data-open-story] buttons: no journey line, lights that dim once their date passes, documented transfers, and
 * soft approximate areas for each stage.
 * A life plays as a film (class .film; not for a record, nor with reduced motion): a title card, then a 21-ray sun
 * travels the real map along the life's route, drawing a gold trail, while each chapter is a large caption, held as
 * long as it takes to read; a closing card offers to watch again or to read the whole story in the panel (.reading).
 * Leaflet is a separate chunk loaded the first time a map opens, and so are the stories themselves (loadStories),
 * so the page itself stays light. */
import { digits, localize, pageLang, typeName, ui as texts } from '../i18n/ui.js';

const LANG = pageLang(), T = texts().map; // the page's language, and the dialog's texts in it
// The stories, in their own chunk: fetched when the page is idle, or when a map opens first. Most visitors never open one.
let LIFE_STORIES, STORIES, RELATED, stories; // the lives as written; every story with each { en, ckb, ar } as its text in LANG; related lives { a, b, why, meet }
const loadStories = () => stories ??= Promise.all([import('../data/life-stories.js'), import('../data/memory-stories.js')])
  .then(([life, memory]) => {
    LIFE_STORIES = life.LIFE_STORIES;
    STORIES = localize({ ...life.LIFE_STORIES, ...memory.MEMORY_STORIES }, LANG);
    RELATED = localize(life.LINKS, LANG);
  })
  .catch(err => { stories = null; throw err; }); // a failure is not kept: the next click tries again
const BASE = import.meta.env.BASE_URL.replace(/\/$/, ''); // files in public/
const ARC = 48; // points along each leg of a journey

(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP_MS = 6500; // guided tour of a record: time on each chapter
  const CARD_MS = 2800; // a film's title card
  // a film: time on a chapter, from its words (about 250 a minute), and to travel between two places
  const holdFor = c => Math.min(13000, Math.max(4500, 1600 + `${c.title} ${c.text}`.split(/\s+/).length * 240));
  const travelFor = (a, b) => Math.min(3200, Math.max(1400, 1000 + a.distanceTo(b) / 350));

  const sun = cls => `<svg class="${cls}" viewBox="-100 -100 200 200" aria-hidden="true">${Array.from({ length: 21 }, (_, i) =>
    `<polygon points="-7.2,-50 7.2,-50 0,-96" transform="rotate(${(i * 360 / 21).toFixed(2)})"/>`).join('')}<circle r="52"/></svg>`;
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  // ---------- a chapter's symbol, by its type: gold line art that draws itself at the chapter's place, and on its card
  // in the storyboard. Symbols only, never a face; a death, a prison or an execution is shown quietly (a candle, a window).
  const ART = {
    sunrise: ['M8 44h44', 'M14 44a16 16 0 0 1 32 0', 'M30 22v-8', 'M18 27l-5-5', 'M42 27l5-5', 'M12 37H5', 'M48 37h7'],
    house: ['M6 50h48', 'M10 50V32h22v18', 'M28 32V20h20v30', 'M10 32h22', 'M28 20h20', 'M15 38h6v6h-6z', 'M36 50v-10h6v10'],
    book: ['M30 18C22 12 12 12 6 14v32c6-2 16-2 24 4 8-6 18-6 24-4V14c-6-2-16-2-24 4z', 'M30 18v32', 'M11 23h13', 'M11 29h13', 'M36 23h13', 'M36 29h13'],
    quill: ['M50 6C34 12 22 26 15 46', 'M50 6c-1 13-11 24-26 29', 'M15 46l-3 8', 'M8 56h22'],
    steps: ['M18 33c3 0 5 4 5 9s-2 9-5 9-5-4-5-9 2-9 5-9z', 'M38 13c3 0 5 4 5 9s-2 9-5 9-5-4-5-9 2-9 5-9z', 'M8 58h.1', 'M14 56h.1', 'M26 31h.1', 'M30 27h.1', 'M48 7h.1'],
    banner: ['M16 54V6', 'M16 8h30l-7 9 7 9H16', 'M10 54h12'],
    flag: ['M12 56V4', 'M12 6h40v27H12z', 'M12 15h40', 'M12 24h40'],
    peak: ['M4 52l16-26 8 10 10-18 18 34z', 'M38 18V6l9 4-9 4'],
    scroll: ['M14 12h30a6 6 0 0 1 0 12', 'M14 12a6 6 0 0 0 0 12v24a6 6 0 0 0 6 6h28V24', 'M22 32h20', 'M22 38h14', 'M44 48a4 4 0 1 0-8 0 4 4 0 1 0 8 0z'],
    laurel: ['M30 52C16 48 10 36 12 20', 'M30 52c14-4 20-16 18-32', 'M13 31c4-1 7 1 8 4', 'M12 22c4 0 6 2 7 5', 'M47 31c-4-1-7 1-8 4', 'M48 22c-4 0-6 2-7 5', 'M30 52v6'],
    window: ['M10 50h40', 'M14 50V26a16 16 0 0 1 32 0v24', 'M22 50V14', 'M30 50V10', 'M38 50V14'],
    column: ['M16 54h28', 'M21 54V26', 'M39 54V32', 'M21 26l6 4 5-6 7 8', 'M42 58l10-5 2 4-10 5z'],
    candle: ['M24 54V28h12v26', 'M18 54h24', 'M30 28v-5', 'M30 23c-5-4-3-10 0-15 3 5 5 11 0 15z'],
    star: ['M30 8v44', 'M8 30h44', 'M15 15l30 30', 'M45 15 15 45', 'M38 30a8 8 0 1 0-16 0 8 8 0 1 0 16 0z'],
  };
  const ART_OF = {
    Birth: 'sunrise', Family: 'house', 'Later life': 'house', Study: 'book', Teaching: 'book', Ideas: 'book', Work: 'book', Judge: 'book',
    Poetry: 'quill', Writing: 'quill', Journey: 'steps', Exile: 'steps', Return: 'steps', Campaign: 'steps', Power: 'banner', Court: 'banner',
    Founding: 'banner', Politics: 'banner', 'Turning point': 'banner', Republic: 'flag', Battle: 'peak', Revolt: 'peak', Treaty: 'scroll',
    Honour: 'laurel', Prison: 'window', Collapse: 'column', Death: 'candle', Burial: 'candle', 'Death & burial': 'candle', Execution: 'candle',
  };
  const glyph = (type, cls = 'lm-glyph') => {
    const kind = ART_OF[type] || 'star';
    const fills = kind === 'flag' // the Kurdish flag of the Republic of Kurdistan: red, white and green, the sun at its heart
      ? '<path class="fill red" d="M12 6h40v9H12z"/><path class="fill white" d="M12 15h40v9H12z"/><path class="fill green" d="M12 24h40v9H12z"/><circle class="fill sun" cx="32" cy="19.5" r="3.5"/>' : '';
    return `<svg class="${cls} ${kind}" viewBox="0 0 60 60" aria-hidden="true">${fills}${ART[kind].map((d, n) =>
      `<path d="${d}" pathLength="1" style="--n:${n}"${kind === 'candle' && n === 3 ? ' class="flame"' : ''}/>`).join('')}</svg>`;
  };

  let leaflet;
  const loadLeaflet = () => leaflet ??= Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
    .then(([m]) => m.default, err => { leaflet = null; throw err; });

  // ---------- dialog ----------
  const dlg = document.createElement('dialog');
  dlg.className = 'lm';
  dlg.setAttribute('aria-labelledby', 'lm-name');
  dlg.setAttribute('data-lenis-prevent', ''); // the page's smooth scrolling leaves the dialog alone
  dlg.innerHTML = `
    <div class="lm-map"></div>
    <div class="lm-shade" aria-hidden="true"></div>
    ${sun('lm-burst')}
    <div class="lm-top">
      <p class="lm-eyebrow">${esc(T.lifeMap)} <span lang="ckb" dir="rtl"></span></p>
      <div class="lm-actions">
        <button type="button" class="lm-btn lm-read">${esc(T.read)}</button>
        <button type="button" class="lm-btn lm-play" autofocus>${esc(T.play)}</button>
        <button type="button" class="lm-btn lm-close" aria-label="${esc(T.close)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      </div>
    </div>
    <aside class="lm-panel">
      <header class="lm-who">
        <p class="lm-ku" lang="ckb" dir="rtl"></p>
        <h1 id="lm-name"></h1>
        <p class="lm-meta"></p>
        <p class="lm-intro"></p>
        <p class="lm-card-actions">
          <button type="button" class="lm-btn lm-play lm-again">${esc(texts().again)}</button>
          <button type="button" class="lm-btn lm-readall">${esc(T.read)}</button>
        </p>
        <p class="lm-card-related"><span>${esc(T.related)}</span></p>
      </header>
      <article class="lm-chapter" aria-live="polite">
        <p class="lm-ghost" lang="ckb" dir="rtl" aria-hidden="true"></p>
        <p class="lm-when"><span class="lm-roll" aria-hidden="true"></span><span class="lm-date" aria-hidden="true"></span><span class="sr-only"></span></p>
        <p class="lm-age"></p>
        <h2 class="lm-title"></h2>
        <p class="lm-place"></p>
        <p class="lm-text"></p>
        <p class="lm-context"></p>
        <figure class="lm-media" hidden><img alt="" decoding="async"><figcaption></figcaption></figure>
        <p class="lm-cert"></p>
      </article>
      <div class="lm-steps">
        <button type="button" class="lm-btn lm-prev" aria-label="${esc(T.prev)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg></button>
        <span class="lm-count"></span>
        <button type="button" class="lm-btn lm-next" aria-label="${esc(T.next)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
      </div>
      <details class="lm-works"><summary>${esc(T.works)}</summary><ul></ul></details>
      <nav class="lm-related" aria-labelledby="lm-related-h"><h2 id="lm-related-h">${esc(T.related)}</h2><ul></ul></nav>
      <p class="lm-sources"></p>
      <p class="lm-offline" hidden>${esc(T.offline)}</p>
    </aside>
    <div class="lm-print-view" hidden>
      <figure><img alt=""><figcaption></figcaption></figure>
      <button type="button" class="lm-btn lm-print-close" aria-label="${esc(T.closePicture)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
    <ol class="lm-board" aria-label="${esc(T.board)}"></ol>
    <p class="lm-leg" dir="auto" hidden></p>
    <div class="lm-timeline">
      <output class="lm-year"></output>
      <div class="lm-track">
        <div class="lm-ticks" aria-hidden="true"></div>
        <div class="lm-ends" aria-hidden="true"><span></span><span></span></div>
        <input type="range" class="lm-range" aria-label="${esc(T.years)}">
      </div>
    </div>`;
  const $ = s => dlg.querySelector(s);
  const ui = {
    mapEl: $('.lm-map'), panel: $('.lm-panel'), timeline: $('.lm-timeline'), chapter: $('.lm-chapter'),
    play: $('.lm-top .lm-play'), read: $('.lm-read'), prev: $('.lm-prev'), next: $('.lm-next'), count: $('.lm-count'),
    range: $('.lm-range'), year: $('.lm-year'), ticks: $('.lm-ticks'), ends: dlg.querySelectorAll('.lm-ends span'), board: $('.lm-board'),
  };

  let L, map, story, chapters = [], markers = {}, active = -1, timer = 0, bounds;
  let film = false, traveller, travelMs = 0, travelRaf = 0, rollRaf = 0, cardTimer = 0; // a life's film
  let marks = [], lines = [], areas = []; // memory records: { layer, chapter } each
  let storyId, tiles, credited = false, way = null, scrubbing = null; // way: a life's whole route; scrubbing: the sun's place on it in a hand
  let prints = [], meets = []; // a life's pictures on the map, and the suns of the lives it meets: { layer, chapter } each
  let coverTimer = 0;
  let glyphMark = null, legs = [], otherMarks = [], born = null, deathAt = -1; // the chapter's symbol, the route's legs, other lives' labels, a life's birth and death
  const pinned = new Set(), routes = new Map(); // other lives whose paths are shown, and their routes
  const root = document.documentElement;

  // ---------- data ----------
  // Undated chapters sit evenly between their dated neighbours on the timeline.
  const prepare = list => {
    if (story.even) return list.map((c, i) => ({ ...c, pos: i, undated: false })); // a record: evenly, in order
    const out = list.map(c => ({ ...c, pos: typeof c.year === 'number' ? c.year : null, undated: typeof c.year !== 'number' }));
    for (let i = 0; i < out.length; i++) {
      if (out[i].pos !== null) continue;
      let j = i;
      while (j < out.length && out[j].pos === null) j++;
      const before = out[i - 1]?.pos, after = out[j]?.pos;
      const a = before ?? (after ?? 0) - (j - i + 1), b = after ?? a + (j - i + 1);
      for (let k = i; k < j; k++) out[k].pos = a + (b - a) * (k - i + 1) / (j - i + 1);
      i = j;
    }
    return out;
  };

  // ---------- map ----------
  const setupMap = () => {
    // no CSS zoom animation: the atlas canvas follows the map's own moves, frame by frame
    map = L.map(ui.mapEl, { zoomControl: false, minZoom: 3, maxZoom: 13, zoomSnap: 0.25, worldCopyJump: true, zoomAnimation: false });
    map.setView([36.5, 44], 5); // a view at once, so layers draw (and have their elements) as soon as they are added
    L.control.zoom({ position: document.documentElement.dir === 'rtl' ? 'bottomleft' : 'bottomright' }).addTo(map); // clear of the panel
    // The record of Anfal: OpenTopoMap's relief and contours, so its villages and valleys read. Free with attribution,
    // no API key. A life is painted on the atlas instead (paintAtlas), with nothing to download while the camera flies.
    tiles = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      subdomains: 'abc', maxZoom: 17,
      attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM · Style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
    }).on('tileerror', () => { $('.lm-offline').hidden = false; });
    ui.mapEl.prepend(cv);
    ui.mapEl.prepend(hv);
    ui.mapEl.append(el('div', { className: 'lm-clouds', innerHTML: '<i></i><i></i><i></i>' })); // soft clouds drifting over the land
    map.createPane('atlas-labels').style.zIndex = 230; // above tiles, below routes and places
    map.on('move viewreset resize', paintAtlas); // in step with the map: Leaflet moves it once a frame, in flight and in a drag
    map.on('movestart zoomstart', () => { moving = true; });
    map.on('moveend', () => { moving = false; paintAtlas(); }); // at rest: the full picture, painted afresh
    map.on('zoomend', () => { const z = map.getZoom(); ui.mapEl.classList.toggle('lm-far', z < 4); ui.mapEl.classList.toggle('lm-near', z > 6.5); });
  };

  // ---------- the drawn atlas (public/atlas/, built by tools/atlas.py): land, lakes, rivers and mountain ranges from
  // Natural Earth, the Zagros in relief from the hero's own heightmap, and a life's route and gold trail, all painted on
  // one canvas whenever the map moves. Not map layers: in flight the camera moves every frame, and the browser redrew
  // vector layers each time (10 fps); a canvas paints the frame in a few milliseconds.
  const ATLAS = '<a href="https://www.naturalearthdata.com">Natural Earth</a> · relief: SRTM, AWS Terrain Tiles';
  const SEAS = { med: [34.6, 18.5], black: [43.3, 34.3], caspian: [41.6, 50.9], red: [20.2, 38.6], atlantic: [37, -38] };
  const cv = el('canvas', { className: 'lm-atlas' }), ctx = cv.getContext('2d');
  const hv = el('canvas', { className: 'lm-halo' }), hvctx = hv.getContext('2d'); // the sea's waterline, on its own so it can breathe (life-map.css)
  const relief = new Image();
  const paint = { route: null, trail: null, len: 0, f: 1, accent: '#f2b632', others: [], leg: null }; // a life's whole route, its trail drawn to f of len, other lives' paths, a highlighted leg
  let atlas, art, paintRaf = 0;
  const loadAtlas = () => atlas ??= fetch(`${BASE}/atlas/atlas.json`).then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .catch(err => { atlas = null; throw err; }); // a failure is not kept: the next map tries again
  const unpack = (q, scale) => { // [lon, lat, dlon, dlat, ...] in 1/scale of a degree (atlas.json's "scale"), to [lat, lon] pairs
    const pts = [];
    for (let i = 0, x = 0, y = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; pts.push([y / scale, x / scale]); }
    return pts;
  };
  // A place in the map's own units: Web Mercator, the whole world 0..1 across; times the zoom's scale, a pixel
  const uOf = (lat, lng) => [lng / 360 + 0.5, 0.5 - Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, lat)) * Math.PI / 360)) / (2 * Math.PI)];
  const thin = (pts, tol) => { // Douglas-Peucker, for the far views
    if (!tol || pts.length < 5) return pts;
    const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
    keep[0] = keep[pts.length - 1] = 1;
    while (stack.length) {
      const [a, b] = stack.pop(), [x0, y0] = pts[a], [x1, y1] = pts[b], dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy);
      let best = 0, at = -1;
      for (let i = a + 1; i < b; i++) {
        const d = n > 1e-12 ? Math.abs(dy * (pts[i][0] - x0) - dx * (pts[i][1] - y0)) / n : Math.hypot(pts[i][0] - x0, pts[i][1] - y0); // a closed ring starts where it ends
        if (d > best) { best = d; at = i; }
      }
      if (best > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  };
  const shape = (lines, tol = 0, closed = true) => {
    const p = new Path2D();
    for (const line of lines) {
      const q = thin(line, tol);
      if (q.length < (closed ? 3 : 2)) continue;
      p.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i < q.length; i++) p.lineTo(q[i][0], q[i][1]);
      if (closed) p.closePath();
    }
    return p;
  };
  const drawAtlas = data => {
    const toU = q => unpack(q, data.scale).map(([lat, lng]) => uOf(lat, lng));
    const land = data.land.flatMap(poly => poly.map(toU)), hatch = document.createElement('canvas');
    hatch.width = hatch.height = 7;
    const h = hatch.getContext('2d');
    h.strokeStyle = 'rgba(232,217,184,.17)';
    h.beginPath(); h.moveTo(0, 7); h.lineTo(7, 0); h.stroke();
    const [cx, cy] = uOf(36.9, 44.3), glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 0.019); // Kurdistan, as if in lamplight
    glow.addColorStop(0, 'rgba(242,182,50,.14)');
    glow.addColorStop(1, 'rgba(242,182,50,0)');
    const [lon0, lat0, lon1, lat1] = data.relief, [rx0, ry0] = uOf(lat1, lon0), [rx1, ry1] = uOf(lat0, lon1); // where relief.webp lies, as tools/atlas.py made it
    art = {
      land: [shape(land), shape(land, 0.15 / 360), shape(land, 0.5 / 360)], // near, middle and far
      ranges: shape(data.ranges.flatMap(g => g.poly.flatMap(p => p.map(toU)))),
      lakes: shape(data.lakes.flatMap(p => p.map(toU))),
      rivers: shape(data.rivers.map(toU), 0, false),
      hatch: ctx.createPattern(hatch, 'repeat'), glow, glowBox: [cx - 0.019, cy - 0.019, 0.038, 0.038], reliefBox: [rx0, ry0, rx1 - rx0, ry1 - ry0],
    };
    relief.onload = schedule;
    relief.src = `${BASE}/atlas/relief.webp`;
    // the land plain, once, as a picture of the lives' part of the world (zoom 4): what shows beyond the full picture in flight
    const [ux0, uy0] = uOf(72, -100), [ux1, uy1] = uOf(-12, 100), us = 4096;
    under.width = Math.round((ux1 - ux0) * us);
    under.height = Math.round((uy1 - uy0) * us);
    const uc = under.getContext('2d');
    uc.setTransform(us, 0, 0, us, -ux0 * us, -uy0 * us);
    uc.fillStyle = '#1f1812'; uc.fill(art.land[1], 'evenodd');
    uc.fillStyle = '#0a0c0e'; uc.fill(art.lakes, 'evenodd');
    art.underBox = [ux0, uy0, ux1 - ux0, uy1 - uy0];
    const label = (at, text, className) => L.marker(at, {
      pane: 'atlas-labels', interactive: false, keyboard: false,
      icon: L.divIcon({ className: `lm-atlas-label ${className}`, iconSize: null, html: `<span>${esc(text)}</span>` }),
    }).addTo(map);
    Object.entries(SEAS).forEach(([k, at]) => label(at, T.seas[k], 'sea'));
    data.ranges.filter(g => g.name).forEach(g => label([g.at[1], g.at[0]], g.name[LANG] ?? g.name.en, 'range'));
    paintAtlas();
  };
  const line = pts => { // a route or trail: its path and length, in map units
    const u = pts.map(q => uOf(q.lat, q.lng));
    let len = 0;
    for (let i = 1; i < u.length; i++) len += Math.hypot(u[i][0] - u[i - 1][0], u[i][1] - u[i - 1][1]);
    return { path: shape([u], 0, false), len };
  };
  const setTrail = pts => { const t = line(pts); paint.trail = t.path; paint.len = t.len; schedule(); };
  const schedule = () => { if (!paintRaf) paintRaf = requestAnimationFrame(paintAtlas); };
  // The atlas in full detail is painted once whenever the map comes to rest, onto a picture a little larger than the
  // screen; while the camera moves, that picture is only moved and scaled, over a plain fill of the land that covers
  // whatever comes into view. Repainting every coast and river in every frame of a flight was too slow.
  const PAD = 0.35, held = document.createElement('canvas'), hctx = held.getContext('2d'), under = document.createElement('canvas');
  const heldHalo = document.createElement('canvas'), hhctx = heldHalo.getContext('2d');
  let rest = null, moving = false, flowTimer = 0; // rest: the view the picture was painted for
  const flowing = () => art && dlg.open && !cv.hidden && !reduce && !root.classList.contains('paused') && !document.hidden; // the rivers move
  const drawArt = (c, s, tx, ty, w, h, dpr, full) => { // the land and water, on canvas c, for a view (in screen pixels)
    const px = v => v / s, land = art.land[Math.min(2, (map.getZoom() < 4 ? 2 : map.getZoom() < 6 ? 1 : 0) + (full ? 0 : 1))];
    art.hatch.setTransform(new DOMMatrix([1 / s, 0, 0, 1 / s, 0, 0])); // the hatching keeps its size on screen
    c.lineJoin = c.lineCap = 'round';
    for (let k = Math.floor(-tx / s); k <= Math.floor((w - tx) / s); k++) { // k: a copy of the world beside this one
      c.setTransform(s * dpr, 0, 0, s * dpr, (tx + k * s) * dpr, ty * dpr);
      if (!full) { c.fillStyle = '#1f1812'; c.fill(land, 'evenodd'); c.fillStyle = '#0a0c0e'; c.fill(art.lakes, 'evenodd'); continue; }
      c.fillStyle = '#1f1812'; c.fill(land, 'evenodd');
      c.strokeStyle = 'rgba(242,182,50,.45)'; c.lineWidth = px(0.9); c.stroke(land);
      c.globalCompositeOperation = 'source-atop'; // on the land only
      c.fillStyle = art.glow; c.fillRect(...art.glowBox);
      c.fillStyle = art.hatch; c.fill(art.ranges);
      if (relief.naturalWidth) { c.globalAlpha = 0.5; c.globalCompositeOperation = 'screen'; c.drawImage(relief, ...art.reliefBox); c.globalAlpha = 1; }
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#0a0c0e'; c.fill(art.lakes, 'evenodd');
      c.strokeStyle = 'rgba(242,182,50,.3)'; c.lineWidth = px(0.7); c.stroke(art.lakes);
      c.strokeStyle = 'rgba(127,168,187,.4)'; c.lineWidth = px(0.9); c.stroke(art.rivers);
    }
  };
  const drawHalo = (c, s, tx, ty, w, dpr) => { // the sea's waterline: a wide, soft stroke along the coasts
    c.lineJoin = 'round';
    for (let k = Math.floor(-tx / s); k <= Math.floor((w - tx) / s); k++) {
      c.setTransform(s * dpr, 0, 0, s * dpr, (tx + k * s) * dpr, ty * dpr);
      c.strokeStyle = 'rgba(242,182,50,.15)'; c.lineWidth = 11 / s; c.stroke(art.land[map.getZoom() < 4 ? 2 : map.getZoom() < 6 ? 1 : 0]);
    }
  };
  function paintAtlas() {
    cancelAnimationFrame(paintRaf);
    paintRaf = 0;
    if (!map || cv.hidden) return;
    const w = cv.clientWidth, h = cv.clientHeight, dpr = moving ? 1 : Math.min(devicePixelRatio || 1, 1.5); // in motion, fewer pixels to fill
    for (const c of [cv, hv]) if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    hvctx.clearRect(0, 0, hv.width, hv.height);
    const s = map.options.crs.scale(map.getZoom()), o = map.getPixelOrigin(), l = map.containerPointToLayerPoint([0, 0]);
    const tx = -o.x - l.x, ty = -o.y - l.y, px = v => v / s; // the screen is the world, scaled by s and moved by tx, ty
    if (art) {
      if (!moving && !(rest && rest.s === s && rest.tx === tx && rest.ty === ty)) { // at rest somewhere new: paint the picture
        const pw = w * PAD, ph = h * PAD;
        held.width = Math.round((w + 2 * pw) * dpr);
        held.height = Math.round((h + 2 * ph) * dpr);
        drawArt(hctx, s, tx + pw, ty + ph, w + 2 * pw, h + 2 * ph, dpr, true);
        heldHalo.width = held.width;
        heldHalo.height = held.height;
        drawHalo(hhctx, s, tx + pw, ty + ph, w + 2 * pw, dpr);
        rest = { s, tx, ty, pw, ph, w, h };
      }
      if (rest) {
        const k = s / rest.s, x = (-rest.pw - rest.tx) * k + tx, y = (-rest.ph - rest.ty) * k + ty; // where the picture lies now
        const pw = (rest.w + 2 * rest.pw) * k, ph = (rest.h + 2 * rest.ph) * k;
        if (x > 0 || y > 0 || x + pw < w || y + ph < h) { // part of the screen beyond it: the plain land there
          ctx.save();
          ctx.beginPath(); ctx.rect(0, 0, cv.width, cv.height); ctx.rect(x * dpr, y * dpr, pw * dpr, ph * dpr); ctx.clip('evenodd');
          ctx.setTransform(s * dpr, 0, 0, s * dpr, tx * dpr, ty * dpr);
          ctx.drawImage(under, ...art.underBox);
          ctx.restore();
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(held, x * dpr, y * dpr, pw * dpr, ph * dpr);
        hvctx.drawImage(heldHalo, x * dpr, y * dpr, pw * dpr, ph * dpr);
      } else drawArt(ctx, s, tx, ty, w, h, dpr, false);
      if (!moving && flowing()) { // the rivers flow: light moving down them, a few times a second while the map rests
        ctx.setTransform(s * dpr, 0, 0, s * dpr, tx * dpr, ty * dpr);
        ctx.setLineDash([px(2), px(12)]);
        ctx.lineDashOffset = -performance.now() / 1000 * px(9);
        ctx.strokeStyle = 'rgba(190,225,240,.5)'; ctx.lineWidth = px(1.3); ctx.lineCap = 'round'; ctx.stroke(art.rivers);
        ctx.lineDashOffset = 0;
      }
    }
    ctx.setTransform(s * dpr, 0, 0, s * dpr, tx * dpr, ty * dpr);
    ctx.lineJoin = ctx.lineCap = 'round';
    if (paint.route) {
      ctx.setLineDash([px(3), px(7)]);
      ctx.strokeStyle = film ? 'rgba(242,182,50,.18)' : 'rgba(242,182,50,.32)'; ctx.lineWidth = px(1.5); ctx.stroke(paint.route);
    }
    ctx.setLineDash([]);
    for (const o of paint.others) { ctx.globalAlpha = 0.85; ctx.strokeStyle = o.color; ctx.lineWidth = px(2); ctx.stroke(o.path); ctx.globalAlpha = 1; } // other lives
    if (paint.leg) { ctx.globalAlpha = 0.9; ctx.strokeStyle = paint.accent; ctx.lineWidth = px(6); ctx.stroke(paint.leg); ctx.globalAlpha = 1; } // the journey under the pointer
    if (paint.trail && paint.f > 0) { // drawn up to f of its length; a wide faint stroke under it is its glow
      const dash = paint.f < 1 ? [paint.len * paint.f, paint.len * 2] : [];
      ctx.setLineDash(dash);
      ctx.globalAlpha = 0.22; ctx.strokeStyle = paint.accent; ctx.lineWidth = px(9); ctx.stroke(paint.trail);
      ctx.globalAlpha = 1; ctx.lineWidth = px(film ? 3 : 2.5); ctx.stroke(paint.trail);
    }
    ctx.setLineDash([]);
    clearTimeout(flowTimer);
    if (!moving && flowing()) flowTimer = setTimeout(schedule, 70);
  }


  // How much of the map the panel (on the left, or on the right on right-to-left pages) and the timeline cover, so
  // the active place lands in the open part.
  const covered = () => {
    const m = ui.mapEl.getBoundingClientRect(), p = ui.panel.getBoundingClientRect(), t = ui.timeline.getBoundingClientRect();
    if (film && !dlg.classList.contains('reading')) { // the caption: beside the place on a wide screen, under it on a phone
      const c = ui.chapter.getBoundingClientRect(), rtl = document.documentElement.dir === 'rtl';
      return c.width < m.width * 0.7
        ? { left: rtl ? 0 : c.right - m.left, right: rtl ? m.right - c.left : 0, bottom: m.bottom - t.top }
        : { left: 0, right: 0, bottom: m.bottom - Math.min(c.top, t.top) };
    }
    const beside = p.top < m.bottom - 40 && p.width < m.width * 0.7;
    return {
      left: beside && p.right < m.left + m.width * 0.7 ? p.right - m.left : 0,
      right: beside && p.left > m.left + m.width * 0.3 ? m.right - p.left : 0,
      bottom: t.top > m.top && t.top < m.bottom ? m.bottom - t.top : 0,
    };
  };

  const fly = (c, duration) => {
    if (!map) return;
    const cov = covered(), p = c.place && story.places[c.place];
    if (!p) {
      map.flyToBounds(bounds, { paddingTopLeft: [cov.left + 50, 90], paddingBottomRight: [cov.right + 60, cov.bottom + 50], maxZoom: 7, animate: !reduce });
      return;
    }
    const z = p.zoom ?? 7.5;
    const center = map.unproject(map.project(p.at, z).add([(cov.right - cov.left) / 2, cov.bottom / 2]), z);
    map.flyTo(center, z, { animate: !reduce, duration: reduce ? 0 : duration });
  };

  const placesInOrder = upto => {
    const pts = [];
    chapters.slice(0, upto + 1).forEach(c => {
      const at = c.place && story.places[c.place].at;
      if (at && pts.at(-1) !== at) pts.push(at);
    });
    return pts;
  };

  // The route between two places: a gentle arc bowing north, as points along it (in the map's own projection)
  const arc = (a, b, n = ARC) => {
    const P = L.Projection.SphericalMercator, p0 = P.project(L.latLng(a)), p2 = P.project(L.latLng(b));
    const d = p2.subtract(p0), up = d.x < 0 ? -1 : 1;
    const c = p0.add(p2).divideBy(2).add(L.point(-d.y * up, d.x * up).multiplyBy(0.18)); // bowed by 0.18 of the distance, northwards
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, u = 1 - t;
      return P.unproject(L.point(u * u * p0.x + 2 * u * t * c.x + t * t * p2.x, u * u * p0.y + 2 * u * t * c.y + t * t * p2.y));
    });
  };
  const journey = upto => { const pts = placesInOrder(upto); return pts.slice(1).flatMap((b, k) => arc(pts[k], b).slice(k ? 1 : 0)); };

  // The trail shown up to a fraction f of its length (1: all of it)
  const drawn = f => { paint.f = f; schedule(); };

  // The film's sun travels one leg, eased as Leaflet eases the camera's flight (a frame's time can fall just before t0,
  // hence the clamp). The trail is laid down whole at the start and revealed along its length.
  const travel = (base, leg, ms) => {
    const line = [...base, ...leg], P = L.Projection.SphericalMercator, pts = line.map(q => P.project(L.latLng(q)));
    const len = [0]; // the length along the line to each point
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const total = len.at(-1) || 1;
    setTrail(line);
    drawn(len[base.length] / total);
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms)), k = (1 - (1 - t) ** 1.5) * (leg.length - 1), j = Math.floor(k), f = k - j;
      const more = j + 1 < leg.length, i = base.length + j;
      traveller.setLatLng(more ? L.latLng(leg[j].lat + (leg[j + 1].lat - leg[j].lat) * f, leg[j].lng + (leg[j + 1].lng - leg[j].lng) * f) : leg[j]);
      drawn((len[i] + (more ? (len[i + 1] - len[i]) * f : 0)) / total);
      if (t < 1) travelRaf = requestAnimationFrame(step);
    };
    travelRaf = requestAnimationFrame(step);
  };

  const nextChapterAt = pid => {
    const at = chapters.flatMap((c, i) => c.place === pid ? [i] : []);
    return chapters[active]?.place === pid ? at[(at.indexOf(active) + 1) % at.length] : at[0];
  };

  const buildMapLayers = () => {
    [...Object.values(markers), traveller, glyphMark, ...otherMarks, ...[...marks, ...lines, ...areas, ...prints, ...meets].map(x => x.layer)].forEach(x => x?.remove());
    glyphMark = null;
    otherMarks = [];
    legs = [];
    markers = {};
    traveller = way = paint.route = paint.trail = null;
    scrubbing = null;
    const memory = story.kind === 'memory';
    if (memory) tiles.addTo(map); else tiles.remove();
    cv.hidden = hv.hidden = memory;
    paint.accent = film ? '#f2b632' : getComputedStyle(dlg).getPropertyValue('--accent').trim() || '#f2b632';
    if (credited === memory) { map.attributionControl[memory ? 'removeAttribution' : 'addAttribution'](ATLAS); credited = !memory; }
    const pin = p => L.divIcon({
      className: `lm-pin${p.approx ? ' approx' : ''}${p.site ? ' site' : ''}`, iconSize: [20, 20], iconAnchor: [10, 10],
      html: `<span class="lm-dot">${memory ? '' : sun('lm-pin-sun')}</span><span class="lm-label">${esc(p.name)}${visits(p) > 1 ? ` <i class="lm-visits">×${digits(visits(p), LANG)}</i>` : ''}</span>`,
    });
    const visits = p => (memory ? 1 : chapters.filter(c => story.places[c.place] === p).length); // a life's stops show how often it came back
    const used = [...new Set(chapters.map(c => c.place).filter(Boolean))];
    used.forEach(pid => {
      const p = story.places[pid];
      markers[pid] = L.marker(p.at, { icon: pin(p), keyboard: true, title: p.name, riseOnHover: true })
        .on('click', () => { stopPlay(); go(nextChapterAt(pid)); })
        .addTo(map);
    });
    // a record's other documented places, its transfers of people, and an approximate area for each stage
    marks = (story.marks || []).map(m => {
      const p = story.places[m.place];
      const layer = L.marker(p.at, { icon: pin(p), keyboard: true, title: `${p.name}: ${m.text}` })
        .on('click', () => { stopPlay(); go(m.chapter); })
        .addTo(map);
      return { layer, chapter: m.chapter, site: p.site };
    });
    lines = (story.lines || []).map(l => ({
      chapter: l.chapter, ends: [l.from, l.to],
      layer: L.polyline([story.places[l.from].at, story.places[l.to].at], { className: 'lm-line', interactive: false }).addTo(map),
    }));
    areas = chapters.flatMap((c, i) => {
      if (!c.area) return [];
      const pts = c.area.map(pid => L.latLng(story.places[pid].at));
      const centre = L.latLng(pts.reduce((s, q) => s + q.lat, 0) / pts.length, pts.reduce((s, q) => s + q.lng, 0) / pts.length);
      const radius = Math.max(15000, ...pts.map(q => centre.distanceTo(q) + 12000));
      return [{ chapter: i, layer: L.circle(centre, { radius, className: 'lm-area', interactive: false }).addTo(map) }];
    });
    if (!memory) { // a life: the whole journey faintly, the travelled part bright
      const pts = journey(chapters.length - 1);
      paint.route = line(pts).path;
      if (pts.length > 1) { // the route as one line, for the sun in a hand: its points, the length to each, and each chapter's stop on it
        const P = L.Projection.SphericalMercator, xy = pts.map(q => P.project(q)), len = [0];
        for (let k = 1; k < xy.length; k++) len.push(len[k - 1] + xy[k].distanceTo(xy[k - 1]));
        way = { pts, len, total: len.at(-1) || 1, stop: chapters.map((c, k) => Math.max(0, placesInOrder(k).length - 1) * ARC) };
      }
      setTrail([]);
      const start = placesInOrder(chapters.length - 1)[0];
      if (film && start) {
        traveller = L.marker(start, {
          icon: L.divIcon({ className: 'lm-traveller', iconSize: [64, 64], iconAnchor: [32, 32], html: sun('lm-traveller-sun') }),
          interactive: false, keyboard: false, zIndexOffset: 2000,
        }).addTo(map);
        grab(traveller.getElement());
      }
      if (start) glyphMark = L.marker(start, { // the chapter's symbol, above its place
        interactive: false, keyboard: false, zIndexOffset: 1800,
        icon: L.divIcon({ className: 'lm-glyph-pin', iconSize: [0, 0], html: '<span class="lm-glyph-box"></span>' }),
      }).addTo(map);
      if (way) { // the legs of the route, from one place to the next, for the pointer to explore
        let prev = null;
        chapters.forEach((c, i) => {
          const p = c.place && story.places[c.place];
          if (!p || (prev && prev.p.at === p.at)) return;
          if (prev) { const k = legs.length; legs.push({ from: prev, to: { p, i }, path: line(way.pts.slice(k * ARC, (k + 1) * ARC + 1)).path }); }
          prev = { p, i };
        });
      }
      // the pictures, as prints at their places, shown once the story reaches them
      prints = chapters.flatMap((c, i) => {
        const at = c.media && placesInOrder(i).at(-1);
        if (!at) return [];
        const [w, h] = c.media.size;
        const layer = L.marker(at, {
          interactive: false, keyboard: false, zIndexOffset: 900,
          icon: L.divIcon({ className: 'lm-print-pin', iconSize: [0, 0], html: `<button type="button" class="lm-print" style="--r:${(i * 5) % 11 - 5}deg"><img src="${BASE}${c.media.src}" alt="" width="${w}" height="${h}" decoding="async"><span class="sr-only">${esc(T.openPicture)}: ${esc(c.media.caption || c.media.alt)}</span></button>` }),
        }).addTo(map);
        const b = layer.getElement().querySelector('button');
        L.DomEvent.disableClickPropagation(b);
        b.addEventListener('click', () => showPrint(c.media, b));
        return [{ layer, chapter: i }];
      });
      // where this life meets another (LINKS' meet, in src/data/life-stories.js): that life's sun beside this one, to follow it
      const shown = {};
      meets = RELATED.filter(l => l.meet && (l.a === storyId || l.b === storyId)).flatMap(l => {
        const to = l.a === storyId ? l.b : l.a, other = LIFE_STORIES[to];
        const here = LIFE_STORIES[storyId].chapters.findIndex(c => c.title.en === l.meet[storyId]);
        const there = other.chapters.findIndex(c => c.title.en === l.meet[to]);
        const at = placesInOrder(here).at(-1); // beside this life's own sun, where the camera is
        if (here < 0 || there < 0 || !at) return [];
        const k = shown[here] = (shown[here] ?? -1) + 1; // several lives met at once stand one above another
        const layer = L.marker(at, {
          interactive: false, keyboard: false, zIndexOffset: 1500,
          icon: L.divIcon({ className: 'lm-meet-pin', iconSize: [0, 0], html: `<button type="button" class="lm-meet" style="--k:${k}">${sun('lm-meet-sun')}<span>${esc(STORIES[to].name)}</span></button>` }),
        }).addTo(map);
        const b = layer.getElement().querySelector('button');
        b.setAttribute('aria-label', T.follow(STORIES[to].name));
        L.DomEvent.disableClickPropagation(b);
        b.addEventListener('click', () => { open(to, b, { at: there }); ui.play.focus(); });
        return [{ layer, chapter: here, to }];
      });
    }
    // the whole view: the places of a life, or a record's villages and towns (its camps and graves lie far away)
    const framed = [...new Set([...used, ...(story.marks || []).map(m => m.place)])].filter(pid => !story.places[pid].site);
    bounds = framed.length === 1
      ? L.latLng(story.places[framed[0]].at).toBounds(400000) // a single place: show 400 km around it
      : L.latLngBounds(framed.map(pid => story.places[pid].at));
    const cov = covered();
    map.fitBounds(bounds, { paddingTopLeft: [cov.left + 50, 90], paddingBottomRight: [cov.right + 60, cov.bottom + 50], animate: false });
  };

  // ---------- panel + timeline ----------
  const fillFigure = (s, id) => {
    $('.lm-ku').textContent = LANG === 'ckb' ? '' : s.ku || ''; // the name in Sorani, unless the page already is
    $('#lm-name').textContent = s.name;
    $('.lm-meta').textContent = [s.native, s.years, s.role].filter(Boolean).join(' · ');
    $('.lm-intro').textContent = s.intro || '';
    dlg.dataset.kind = s.kind || 'poet';
    const memory = s.kind === 'memory';
    $('.lm-eyebrow').firstChild.textContent = `${memory ? T.record : T.kindLife(T.kinds[s.kind] || T.kinds.life)} `;
    $('.lm-eyebrow span').textContent = LANG === 'ckb' ? '' : memory ? 'یادەوەری' : 'نەخشەی ژیان'; // the Sorani beside it, except on the Sorani page
    $('.lm-close').setAttribute('aria-label', memory ? T.closeRecord : T.close);
    ui.range.setAttribute('aria-label', memory ? T.recordRange : T.years);

    const works = $('.lm-works');
    works.hidden = !s.works?.length;
    works.querySelector('ul').replaceChildren(...(s.works || []).map(w =>
      el('li', {}, el('b', { textContent: w.title }), w.when ? ` (${w.when})` : '', w.note ? el('span', { textContent: ` ${w.note}` }) : '')));

    // related lives: in the panel with the reason; on the film's closing card, the names only
    const related = RELATED.filter(l => l.a === id || l.b === id).map(l => ({ to: l.a === id ? l.b : l.a, why: l.why }));
    const link = r => { const b = el('button', { type: 'button', className: 'lm-goto', textContent: STORIES[r.to].name, title: r.why }); b.dataset.to = r.to; return b; };
    $('.lm-related').hidden = $('.lm-card-related').hidden = !related.length;
    const showPath = r => { const b = el('button', { type: 'button', className: 'lm-path', textContent: T.showPath }); b.dataset.path = r.to; b.setAttribute('aria-pressed', pinned.has(r.to)); return b; };
    $('.lm-related ul').replaceChildren(...related.map(r => el('li', {}, link(r), showPath(r), el('span', { textContent: r.why }))));
    $('.lm-card-related').replaceChildren($('.lm-card-related span'), ...related.map(link));

    const sources = $('.lm-sources');
    sources.replaceChildren(T.sources);
    s.sources.forEach((src, i) => sources.append(i ? ' · ' : '', el('a', { href: src.url, textContent: src.label, target: '_blank', rel: 'noopener' })));

    ui.board.replaceChildren(...(s.kind === 'memory' ? [] : chapters.map((c, i) => { // the storyboard (not for a record)
      const b = el('button', { type: 'button', className: 'lm-frame', innerHTML: `${glyph(c.type, 'lm-frame-art')}<b>${esc(c.when)}</b><span>${esc(c.title)}</span>` });
      b.dataset.i = i;
      return el('li', {}, b);
    })));

    const first = chapters[0].pos, last = chapters.at(-1).pos;
    Object.assign(ui.range, { min: first, max: last, step: 'any' });
    ui.ends[0].textContent = chapters[0].when;
    ui.ends[1].textContent = chapters.at(-1).when;
    ui.ticks.replaceChildren(...chapters.map(c => el('span', {
      className: 'lm-tick' + (c.undated ? ' undated' : ''),
      title: `${c.when}: ${c.title}`,
    })));
    [...ui.ticks.children].forEach((t, i) => { t.style.left = `${last > first ? (chapters[i].pos - first) / (last - first) * 100 : 50}%`; });
  };

  // The date. In the film: the year large, counting up (or down) from the last chapter's, and the date as written in
  // a small line below it when it says more (or there is no year); screen readers get the date at once.
  const roll = (text, from) => {
    const node = $('.lm-roll'), m = text.match(/[0-9٠-٩]{4}/), caption = film && !dlg.classList.contains('reading');
    cancelAnimationFrame(rollRaf);
    $('.lm-when .sr-only').textContent = text;
    node.textContent = caption ? m?.[0] ?? '' : text;
    $('.lm-date').textContent = caption && text.trim() !== m?.[0] ? text : '';
    const to = m && +m[0].replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    if (!caption || reduce || !m || from == null || from === to) return;
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - t0) / 900));
      node.textContent = digits(Math.round(from + (to - from) * (1 - (1 - t) ** 3)), LANG);
      if (t < 1) rollRaf = requestAnimationFrame(step);
    };
    rollRaf = requestAnimationFrame(step);
  };

  const fillChapter = (c, i, from) => {
    const p = c.place && story.places[c.place];
    $('.lm-ghost').textContent = p?.ku || '';
    roll(c.when, from);
    const age = born && typeof c.year === 'number' && i > born.i && (deathAt < 0 || i <= deathAt) ? Math.floor(c.year) - born.year : 0;
    $('.lm-age').textContent = age > 0 ? T.age(digits(age, LANG)) : ''; // from the years alone, so 'about'
    $('.lm-title').textContent = c.title;
    const place = $('.lm-place');
    place.replaceChildren(el('b', { textContent: typeName(c.type, LANG) }), p ? p.name : story.kind === 'memory' ? '' : T.noPlace);
    if (p?.approx) place.append(el('span', { className: 'lm-approx', textContent: T.approxPlace }));
    if (c.area) place.append(el('span', { className: 'lm-approx', textContent: T.approxArea }));
    $('.lm-text').textContent = c.text;
    $('.lm-context').textContent = c.context || '';

    const media = $('.lm-media');
    media.hidden = !c.media;
    if (c.media) {
      const [width, height] = c.media.size; // the space is kept before the picture arrives, so the text below stays put
      Object.assign(media.querySelector('img'), { width, height, src: BASE + c.media.src, alt: c.media.alt });
      media.querySelector('figcaption').textContent = [c.media.caption, c.media.credit].filter(Boolean).join(' · ');
    }

    const cert = $('.lm-cert');
    cert.dataset.c = c.certainty;
    const src = story.sources[c.src ?? 0];
    cert.replaceChildren(el('b', { textContent: T.certainty[c.certainty] }),
      el('span', { textContent: [c.note, p?.note].filter(Boolean).join(' ') }),
      src ? el('a', { href: src.url, textContent: src.label, target: '_blank', rel: 'noopener' }) : '');

    ui.count.textContent = digits(`${i + 1} / ${chapters.length}`, LANG);
    ui.prev.disabled = i === 0;
    ui.next.disabled = i === chapters.length - 1;

    ui.chapter.classList.remove('swap');
    void ui.chapter.offsetWidth; // restart the chapter's entrance
    ui.chapter.classList.add('swap');
  };

  // One step of the story: map, markers, route, panel and timeline all follow `i`.
  const go = (i, { fromRange = false, still = false } = {}) => { // still: the sun is in a hand; leave it and the camera
    i = Math.max(0, Math.min(chapters.length - 1, i));
    if (i === active && !fromRange) return;
    const before = active;
    active = i;
    const c = chapters[i];
    fillChapter(c, i, before >= 0 ? Math.round(chapters[before].pos) : null);
    [...ui.ticks.children].forEach((t, k) => { t.classList.toggle('on', k === i); t.classList.toggle('seen', k < i); });
    ui.ticks.style.transition = '';
    ui.ticks.style.setProperty('--p', pct(c.pos));
    if (!fromRange) ui.range.value = c.pos;
    ui.year.textContent = c.when;
    ui.range.setAttribute('aria-valuetext', `${c.when}: ${c.title}`);
    markBoard(i);

    if (!map) return;
    const linked = new Set(lines.filter(l => i >= l.chapter).flatMap(l => l.ends)); // places a drawn transfer reaches
    Object.entries(markers).forEach(([pid, m]) => {
      const node = m.getElement();
      node?.classList.toggle('on', pid === c.place);
      node?.classList.toggle('seen', chapters.slice(0, i).some(x => x.place === pid));
      node?.classList.toggle('shown', linked.has(pid) || chapters.slice(0, i + 1).some(x => x.place === pid)); // a record's sites appear when reached
      m.setZIndexOffset(pid === c.place ? 1000 : 0);
    });
    // a record: a place's light dims once the record passes its date, its name kept; transfers and areas appear
    marks.forEach(m => {
      const node = m.layer.getElement();
      node?.classList.toggle('on', m.chapter === i);
      node?.classList.toggle(m.site ? 'shown' : 'seen', m.site ? i >= m.chapter : i > m.chapter);
    });
    dlg.classList.toggle('lm-names', !!c.names);
    lines.forEach(l => { const path = l.layer.getElement(); path?.classList.toggle('shown', i >= l.chapter); path?.classList.toggle('now', i === l.chapter); });
    areas.forEach(a => { const path = a.layer.getElement(); path?.classList.toggle('shown', i === a.chapter); path?.classList.toggle('past', i > a.chapter); });
    prints.forEach(p => p.layer.getElement()?.classList.toggle('shown', i >= p.chapter));
    meets.forEach(m => m.layer.getElement()?.classList.toggle('shown', i === m.chapter));
    refreshOthers();
    if (still) { showGlyph(c, 0); return; }
    cancelAnimationFrame(travelRaf);
    travelMs = 0;
    const from = before >= 0 && placesInOrder(before).at(-1), to = placesInOrder(i).at(-1);
    if (traveller && i === before + 1 && from && to && from !== to) { // the next chapter is somewhere else: travel there
      travelMs = travelFor(L.latLng(from), L.latLng(to));
      travel(journey(before), arc(from, to), travelMs);
      fly(c, travelMs / 1000);
      showGlyph(c, travelMs); // drawn once the sun arrives
      return;
    }
    if (story.kind !== 'memory') setTrail(journey(i));
    drawn(1);
    if (traveller && to) traveller.setLatLng(to);
    fly(c);
    showGlyph(c, 0);
  };
  // The chapter's symbol draws itself above its place; for a poem or a book, its title is written beside it in Sorani
  const showGlyph = (c, delay) => {
    const at = glyphMark && placesInOrder(active).at(-1), box = at && glyphMark.getElement()?.querySelector('.lm-glyph-box');
    if (!box) return;
    glyphMark.setLatLng(at);
    const title = ART_OF[c.type] === 'quill' && LIFE_STORIES[storyId]?.chapters[active]?.title;
    box.innerHTML = glyph(c.type) + (title ? `<span class="lm-glyph-line" lang="ckb" dir="rtl">${esc(title.ckb ?? title)}</span>` : '');
    box.style.setProperty('--delay', `${delay}ms`);
    box.classList.remove('draw');
    void box.offsetWidth; // start the drawing again
    box.classList.add('draw');
  };
  // The storyboard: a card for every chapter, the present one lit and brought into view
  const markBoard = i => {
    [...ui.board.children].forEach((li, k) => {
      const b = li.firstChild;
      b.classList.toggle('on', k === i);
      b.classList.toggle('seen', k < i);
      if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    const cur = ui.board.children[i];
    if (cur && ui.board.clientWidth) ui.board.scrollTo({ left: cur.offsetLeft - ui.board.clientWidth / 2 + cur.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
  };
  // Other lives' paths beside this one: those asked for (.lm-path), and any this chapter meets
  const ACCENT = { leader: '#e2574c', scholar: '#4cbf72', poet: '#f2b632' };
  const routeOf = id => {
    if (!routes.has(id)) {
      const o = STORIES[id], pts = [];
      o.chapters.forEach(c => { const at = c.place && o.places[c.place].at; if (at && pts.at(-1) !== at) pts.push(at); });
      routes.set(id, { stops: pts, path: line(pts.slice(1).flatMap((b, k) => arc(pts[k], b).slice(k ? 1 : 0))).path });
    }
    return routes.get(id);
  };
  const refreshOthers = () => {
    if (!map || story.kind === 'memory') return;
    otherMarks.forEach(m => m.remove());
    otherMarks = [];
    const ids = new Set([...pinned, ...meets.filter(m => m.chapter === active).map(m => m.to)]);
    paint.others = [...ids].map(id => {
      const r = routeOf(id), mine = ACCENT[story.kind] ?? ACCENT.poet, color = (ACCENT[STORIES[id].kind] ?? ACCENT.poet) === mine ? '#e8d9b8' : ACCENT[STORIES[id].kind] ?? ACCENT.poet;
      if (r.stops[0] && pinned.has(id)) otherMarks.push(L.marker(r.stops[0], { // the other life's name, where it began (a met life's sun names it already)
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'lm-other', iconSize: null, html: `<span style="--c:${color}">${esc(STORIES[id].name)}</span>` }),
      }).addTo(map));
      return { path: r.path, color };
    });
    schedule();
  };
  const pct = pos => { const first = +ui.range.min, last = +ui.range.max; return `${last > first ? (pos - first) / (last - first) * 100 : 0}%`; };

  // ---------- the sun in a hand: drag it along the route, or move the timeline, and the life follows ----------
  const pointAt = s => {
    const j = Math.min(Math.floor(s), way.pts.length - 1), a = way.pts[j], b = way.pts[j + 1] ?? a, f = s - j;
    return L.latLng(a.lat + (b.lat - a.lat) * f, a.lng + (b.lng - a.lng) * f);
  };
  const scrub = s => {
    const j = Math.min(Math.floor(s), way.len.length - 1);
    traveller.setLatLng(pointAt(s));
    drawn((way.len[j] + ((way.len[j + 1] ?? way.len[j]) - way.len[j]) * (s - j)) / way.total);
  };
  const chapterAt = s => { // the first chapter at the stop nearest the sun
    const near = way.stop.reduce((a, v) => (Math.abs(v - s) <= Math.abs(a - s) ? v : a), way.stop[0]);
    return way.stop.indexOf(near);
  };
  // the point of the route nearest the pointer, preferring the stretch the sun is already on (a route can cross itself)
  const nearest = (p, from) => {
    let best = Infinity, s = from, a = map.latLngToContainerPoint(way.pts[0]);
    for (let j = 1; j < way.pts.length; j++) {
      const b = map.latLngToContainerPoint(way.pts[j]), d = b.subtract(a), dd = d.x * d.x + d.y * d.y;
      const t = dd ? Math.max(0, Math.min(1, ((p.x - a.x) * d.x + (p.y - a.y) * d.y) / dd)) : 0;
      const cost = a.add(d.multiplyBy(t)).distanceTo(p) + Math.abs(j - 1 + t - from) * 0.25;
      if (cost < best) { best = cost; s = j - 1 + t; }
      a = b;
    }
    return s;
  };
  const startScrub = () => {
    stopPlay();
    clearTimeout(cardTimer);
    cancelAnimationFrame(travelRaf);
    map.stop();
    dlg.classList.remove('card', 'ended');
    dlg.classList.add('dragging');
    setTrail(way.pts);
    scrubbing = way.stop[Math.max(active, 0)];
  };
  const moveScrub = s => { scrubbing = s; scrub(s); const i = chapterAt(s); if (i !== active) go(i, { still: true }); };
  const settle = () => { // let go: the sun slides to its chapter's place, and the camera follows
    const s0 = scrubbing, s1 = way.stop[active], t0 = performance.now();
    scrubbing = null;
    dlg.classList.remove('dragging');
    cancelAnimationFrame(travelRaf);
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - t0) / 450));
      scrub(s0 + (s1 - s0) * (1 - (1 - t) ** 3));
      if (t < 1) travelRaf = requestAnimationFrame(step);
      else { setTrail(journey(active)); drawn(1); }
    };
    travelRaf = requestAnimationFrame(step);
    fly(chapters[active]);
  };
  const grab = node => {
    node.title = T.drag;
    L.DomEvent.disableClickPropagation(node);
    node.addEventListener('pointerdown', e => {
      if (!way || e.button > 0) return;
      e.preventDefault();
      e.stopPropagation();
      node.setPointerCapture(e.pointerId);
      map.dragging.disable();
      startScrub();
    });
    node.addEventListener('pointermove', e => { if (scrubbing != null && node.hasPointerCapture(e.pointerId)) moveScrub(nearest(map.mouseEventToContainerPoint(e), scrubbing)); });
    const end = e => { if (scrubbing == null || !node.hasPointerCapture(e.pointerId)) return; map.dragging.enable(); settle(); };
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
  };

  // ---------- a picture, opened from its print on the map ----------
  const view = $('.lm-print-view');
  let printFrom = null;
  const showPrint = (m, from) => {
    stopPlay();
    printFrom = from;
    const [width, height] = m.size;
    Object.assign(view.querySelector('img'), { width, height, src: BASE + m.src, alt: m.alt });
    view.querySelector('figcaption').textContent = [m.caption, m.credit].filter(Boolean).join(' · ');
    view.hidden = false;
    view.querySelector('.lm-print-close').focus();
  };
  const hidePrint = () => { if (view.hidden) return; view.hidden = true; printFrom?.focus(); printFrom = null; };
  view.querySelector('.lm-print-close').addEventListener('click', hidePrint);
  view.addEventListener('click', e => { if (e.target === view) hidePrint(); });
  dlg.addEventListener('cancel', e => { if (!view.hidden) { e.preventDefault(); hidePrint(); } }); // Esc closes the picture first

  // ---------- guided tour; a life plays as a film ----------
  const stopPlay = () => {
    clearTimeout(timer);
    timer = 0;
    dlg.classList.remove('playing');
    ui.play.textContent = T.play;
    if (active >= 0) { ui.ticks.style.transition = ''; ui.ticks.style.setProperty('--p', pct(chapters[active].pos)); }
  };
  const finish = () => { // the closing card over the whole journey
    stopPlay();
    dlg.classList.add('card', 'ended');
    if (map) fly({ place: null });
  };
  const playNext = () => {
    const ms = film ? travelMs + holdFor(chapters[active]) : STEP_MS;
    if (film && active < chapters.length - 1) { // the timeline fills toward the next chapter while this one holds
      ui.ticks.style.transition = `--p ${ms}ms linear`;
      ui.ticks.style.setProperty('--p', pct(chapters[active + 1].pos));
    }
    timer = setTimeout(() => {
      if (active >= chapters.length - 1) return film ? finish() : stopPlay();
      go(active + 1);
      playNext();
    }, ms);
  };
  const play = () => {
    clearTimeout(cardTimer);
    dlg.classList.remove('card', 'ended');
    if (active < 0 || active >= chapters.length - 1) { active = -1; go(0); }
    dlg.classList.add('playing');
    ui.play.textContent = T.pause;
    playNext();
  };
  ui.play.addEventListener('click', () => (timer ? stopPlay() : play()));
  $('.lm-again').addEventListener('click', () => { active = -1; play(); });

  // Reading: the film stops and the whole story returns to the panel, with its works and sources
  const reading = on => {
    clearTimeout(cardTimer);
    if (on) stopPlay();
    dlg.classList.toggle('reading', on);
    dlg.classList.remove('card', 'ended');
    ui.read.textContent = on ? T.watch : T.read;
    if (active < 0) go(0);
    else {
      roll(chapters[active].when, null); // the date as the panel or the caption shows it
      if (map) requestAnimationFrame(() => fly(chapters[active])); // the open part of the map has moved
    }
    if (!on && !timer) play();
  };
  ui.read.addEventListener('click', () => reading(!dlg.classList.contains('reading')));
  $('.lm-readall').addEventListener('click', () => reading(true));

  const step = d => { clearTimeout(cardTimer); stopPlay(); dlg.classList.remove('card', 'ended'); go(active + d); };
  ui.board.addEventListener('click', e => {
    const b = e.target.closest('.lm-frame');
    if (!b) return;
    clearTimeout(cardTimer); stopPlay(); dlg.classList.remove('card', 'ended');
    go(+b.dataset.i);
  });
  const hint = b => Object.entries(markers).forEach(([pid, m]) => m.getElement()?.classList.toggle('hint', !!b && chapters[+b.dataset.i]?.place === pid)); // a card's place, lit
  ui.board.addEventListener('pointerover', e => hint(e.target.closest('.lm-frame')));
  ui.board.addEventListener('pointerout', () => hint(null));
  dlg.addEventListener('click', e => { // show or hide a related life's path
    const b = e.target.closest('.lm-path');
    if (!b) return;
    if (pinned.has(b.dataset.path)) pinned.delete(b.dataset.path); else pinned.add(b.dataset.path);
    b.setAttribute('aria-pressed', pinned.has(b.dataset.path));
    refreshOthers();
  });

  // A journey under the pointer (or a tap): from where to where, and when; the leg lights up
  const legTip = $('.lm-leg');
  let legRaf = 0, legTimer = 0;
  const legNear = p => { // the leg passing within 12 px of p, or -1
    let best = 12, at = -1;
    legs.forEach((leg, k) => {
      let a = map.latLngToContainerPoint(way.pts[k * ARC]);
      for (let j = k * ARC + 1; j <= (k + 1) * ARC; j++) {
        const b = map.latLngToContainerPoint(way.pts[j]), d = b.subtract(a), dd = d.x * d.x + d.y * d.y;
        const t = dd ? Math.max(0, Math.min(1, ((p.x - a.x) * d.x + (p.y - a.y) * d.y) / dd)) : 0;
        const dist = a.add(d.multiplyBy(t)).distanceTo(p);
        if (dist < best) { best = dist; at = k; }
        a = b;
      }
    });
    return at;
  };
  const showLeg = (k, x, y) => {
    paint.leg = k >= 0 ? legs[k].path : null;
    schedule();
    legTip.hidden = k < 0;
    if (k < 0) return;
    const { from, to } = legs[k], arrow = root.dir === 'rtl' ? '←' : '→';
    legTip.textContent = `${from.p.name} ${arrow} ${to.p.name} · ${chapters[from.i].when} – ${chapters[to.i].when}`;
    legTip.style.left = `${Math.min(x + 14, innerWidth - legTip.offsetWidth - 8)}px`;
    legTip.style.top = `${y + 16}px`;
  };
  ui.mapEl.addEventListener('pointermove', e => {
    if (!map || !legs.length || scrubbing != null || e.pointerType === 'touch' || e.buttons) return;
    cancelAnimationFrame(legRaf);
    legRaf = requestAnimationFrame(() => showLeg(legNear(map.mouseEventToContainerPoint(e)), e.clientX, e.clientY));
  });
  ui.mapEl.addEventListener('pointerleave', () => { cancelAnimationFrame(legRaf); if (!legTip.hidden) showLeg(-1); });
  ui.mapEl.addEventListener('click', e => { // a tap on a phone: the leg for three seconds
    if (!map || !legs.length || e.target.closest('.leaflet-marker-icon')) return;
    const k = legNear(map.mouseEventToContainerPoint(e));
    showLeg(k, e.clientX, e.clientY);
    clearTimeout(legTimer);
    if (k >= 0) legTimer = setTimeout(() => showLeg(-1), 3000);
  });

  ui.prev.addEventListener('click', () => step(-1));
  ui.next.addEventListener('click', () => step(1));

  // Scrubbing shows the year under the thumb and jumps to the chapter it has reached.
  ui.range.addEventListener('input', () => {
    clearTimeout(cardTimer);
    stopPlay();
    dlg.classList.remove('card', 'ended');
    const v = +ui.range.value;
    let i = 0;
    chapters.forEach((c, k) => { if (c.pos <= v + 1e-6) i = k; });
    if (traveller && way) { // the sun follows the slider along the route, between its chapters' stops
      if (scrubbing == null) startScrub();
      const c = chapters[i], n = chapters[i + 1];
      scrubbing = n && n.pos > c.pos ? way.stop[i] + (way.stop[i + 1] - way.stop[i]) * (v - c.pos) / (n.pos - c.pos) : way.stop[i];
      scrub(scrubbing);
      if (i !== active) go(i, { fromRange: true, still: true });
    } else if (i !== active) go(i, { fromRange: true });
    if (!chapters[i].undated && !story.even) ui.year.textContent = digits(Math.round(v), LANG);
  });
  ui.range.addEventListener('change', () => {
    ui.range.value = chapters[active].pos;
    ui.year.textContent = chapters[active].when;
    if (scrubbing != null) settle();
  });
  // Arrow keys step chapter by chapter instead of by fractions of a year.
  ui.range.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    step(d);
  });

  // ---------- open / close ----------
  const close = () => {
    clearTimeout(coverTimer);
    root.classList.remove('lm-covered'); // the page shows again as the iris closes
    stopPlay();
    clearTimeout(cardTimer);
    cancelAnimationFrame(travelRaf);
    if (reduce) return dlg.close();
    dlg.classList.add('closing');
    setTimeout(() => dlg.close(), 480); // not animationend: it never fires when motion is reduced
  };
  $('.lm-close').addEventListener('click', close);
  dlg.addEventListener('click', e => { // a related life opens in its place
    const b = e.target.closest('.lm-goto');
    if (!b) return;
    open(b.dataset.to, b);
    ui.play.focus(); // the button pressed is gone
  });
  dlg.addEventListener('close', () => {
    clearTimeout(coverTimer);
    root.classList.remove('lm-covered');
    document.dispatchEvent(new Event('motion')); // the hero and the embers behind may move again (hero3d.js, site.js)
    stopPlay(); clearTimeout(cardTimer); cancelAnimationFrame(travelRaf); dlg.classList.remove('closing');
    history.replaceState(null, '', location.pathname + location.search); // the address loses the story's link
  });

  const open = async (id, origin, { at } = {}) => { // at: a chapter to begin from, coming from another life
    try { await loadStories(); } catch { return; }
    story = STORIES[id];
    if (!story) return;
    storyId = id;
    view.hidden = true;
    if (!dlg.isConnected) document.body.append(dlg);
    const box = origin?.getBoundingClientRect(), r = box && box.bottom > 0 && box.top < innerHeight ? box : null; // the iris opens from the button, if it is in view
    dlg.style.setProperty('--ox', r ? `${r.left + r.width / 2}px` : '50%');
    dlg.style.setProperty('--oy', r ? `${r.top + r.height / 2}px` : '50%');
    stopPlay();
    clearTimeout(cardTimer);
    cancelAnimationFrame(travelRaf);
    film = !reduce && !root.classList.contains('paused') && story.kind !== 'memory'; // "Pause motion" (site.js) is heeded like reduced motion
    dlg.classList.toggle('film', film);
    dlg.classList.remove('reading', 'ended');
    dlg.classList.toggle('card', film); // the title card, until the film starts
    ui.read.textContent = T.read;
    chapters = prepare(story.chapters);
    active = -1;
    const b = chapters.findIndex(c => c.type === 'Birth' && typeof c.year === 'number');
    born = b >= 0 ? { i: b, year: Math.floor(chapters[b].year) } : null;
    deathAt = chapters.findIndex(c => ['Death', 'Death & burial', 'Execution'].includes(c.type));
    pinned.clear();
    paint.others = [];
    paint.leg = null;
    legTip.hidden = true;
    fillFigure(story, id);
    dlg.classList.remove('closing');
    if (!dlg.open) { // (already open when one life leads to another)
      dlg.showModal();
      document.dispatchEvent(new Event('motion')); // the page behind rests (hero3d.js, site.js)
      clearTimeout(coverTimer); // and once the iris has opened over it, it is hidden: even still, its effects cost every frame of a flight
      coverTimer = setTimeout(() => { if (dlg.open && !dlg.classList.contains('closing')) root.classList.add('lm-covered'); }, reduce ? 0 : 1000);
    }
    history.replaceState(null, '', `#${id}`); // a link to this story, to share (see the end of this file)
    ui.panel.scrollTop = 0;
    go(0);

    const begin = () => { if (dlg.open && dlg.classList.contains('card')) play(); }; // the title card, then the film
    try {
      L = await loadLeaflet();
    } catch {
      $('.lm-offline').hidden = false;
      if (at != null) { dlg.classList.remove('card'); go(at); }
      if (film) cardTimer = setTimeout(begin, CARD_MS); // no map: the story still plays
      return;
    }
    $('.lm-offline').hidden = true;
    if (!map) setupMap();
    if (!art && story.kind !== 'memory') loadAtlas().then(d => { if (!art) drawAtlas(d); }, () => { $('.lm-offline').hidden = false; }); // the record keeps its tiles
    map.invalidateSize();
    buildMapLayers();
    const first = active;
    active = -1;
    if (at != null) { dlg.classList.remove('card'); go(at); if (film) play(); }
    else if (film) cardTimer = setTimeout(begin, CARD_MS);
    else setTimeout(() => go(first), reduce ? 0 : 450); // a beat on the whole life, then into the first place
  };

  // ---------- entry points: buttons that open a record ([data-open-story]), and each figure's years line ----------
  document.querySelectorAll('[data-open-story]').forEach(b => b.addEventListener('click', () => open(b.dataset.openStory, b)));
  document.querySelectorAll('[data-story]').forEach(card => {
    const btn = el('button', { type: 'button', className: 'fig-enter', innerHTML: `${sun('')}<span>${esc(T.lifeMap)}</span>` });
    btn.setAttribute('aria-label', T.open(card.closest('.about')?.querySelector('h3')?.textContent ?? '')); // the figure's name, as the card shows it
    btn.addEventListener('click', e => { e.stopPropagation(); open(card.dataset.story, btn); });
    (card.querySelector('.yrs') || card).append(btn);
    card.classList.add('has-story');
    card.addEventListener('click', () => open(card.dataset.story, card));
  });

  // a story's own link (/#khani, /ckb/#anfal) opens it
  const known = new Set([...document.querySelectorAll('[data-story], [data-open-story]')].map(e => e.dataset.story ?? e.dataset.openStory));
  const fromLink = () => { const id = decodeURIComponent(location.hash.slice(1)); if (known.has(id) && !dlg.open) open(id); };
  addEventListener('hashchange', fromLink);
  fromLink();
  const prefetch = () => loadStories().catch(() => {}); // ready before the first click
  if ('requestIdleCallback' in window) requestIdleCallback(prefetch); else setTimeout(prefetch, 2000);
})();
