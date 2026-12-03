/* Life map: a figure's life told as places on a map, chapters in a panel and a year timeline.
 * Opened from the figures gallery (any [data-story] element). Content: src/data/life-stories.js.
 * The same dialog tells the Memory chapter's records (kind 'memory', src/data/memory-stories.js), opened from
 * [data-open-story] buttons: no journey line, lights that dim once their date passes, documented transfers, and
 * soft approximate areas for each stage.
 * A life plays as a film (class .film; not for a record, nor with reduced motion): a title card, then a 21-ray sun
 * travels the real map along the life's route, drawing a gold trail, while each chapter is a large caption, held as
 * long as it takes to read; a closing card offers to watch again or to read the whole story in the panel (.reading).
 * Leaflet is a separate chunk loaded the first time a map opens, so the page itself stays light. */
import { LIFE_STORIES, LINKS } from '../data/life-stories.js';
import { MEMORY_STORIES } from '../data/memory-stories.js';
import { digits, localize, pageLang, typeName, ui as texts } from '../i18n/ui.js';

const LANG = pageLang(), T = texts().map; // the page's language, and the dialog's texts in it
const STORIES = localize({ ...LIFE_STORIES, ...MEMORY_STORIES }, LANG); // every { en, ckb, ar } as its text in LANG
const RELATED = localize(LINKS, LANG); // related lives: pairs { a, b, why }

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
        <button type="button" class="lm-btn lm-read" aria-pressed="false">${esc(T.read)}</button>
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
    range: $('.lm-range'), year: $('.lm-year'), ticks: $('.lm-ticks'), ends: dlg.querySelectorAll('.lm-ends span'),
  };

  let L, map, story, chapters = [], markers = {}, route, done, active = -1, timer = 0, bounds;
  let film = false, traveller, travelMs = 0, travelRaf = 0, rollRaf = 0, cardTimer = 0; // a life's film
  let marks = [], lines = [], areas = []; // memory records: { layer, chapter } each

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
    map = L.map(ui.mapEl, { zoomControl: false, minZoom: 3, maxZoom: 13, zoomSnap: 0.25, worldCopyJump: true });
    L.control.zoom({ position: document.documentElement.dir === 'rtl' ? 'bottomleft' : 'bottomright' }).addTo(map); // clear of the panel
    // OpenTopoMap: relief shading and contours, so the mountains read. Free with attribution, no API key.
    L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      subdomains: 'abc', maxZoom: 17,
      attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM · Style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
    }).on('tileerror', () => { $('.lm-offline').hidden = false; }).addTo(map);
  };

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
  const arc = (a, b, n = 48) => {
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
  const drawn = f => {
    const path = done?.getElement();
    if (!path) return;
    path.setAttribute('pathLength', 1);
    path.style.strokeDasharray = f < 1 ? '1' : '';
    path.style.strokeDashoffset = f < 1 ? 1 - f : '';
  };

  // The film's sun travels one leg, eased as Leaflet eases the camera's flight (a frame's time can fall just before t0,
  // hence the clamp). The trail is laid down whole at the start and revealed along its length: Leaflet redraws a line
  // only when the camera stops, and redrawn mid-flight it drifted from the sun.
  const travel = (base, leg, ms) => {
    const line = [...base, ...leg], P = L.Projection.SphericalMercator, pts = line.map(q => P.project(L.latLng(q)));
    const len = [0]; // the length along the line to each point
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const total = len.at(-1) || 1;
    done.setLatLngs(line);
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
    [...Object.values(markers), route, done, traveller, ...[...marks, ...lines, ...areas].map(x => x.layer)].forEach(x => x?.remove());
    markers = {};
    route = done = traveller = null;
    const memory = story.kind === 'memory';
    const pin = p => L.divIcon({
      className: `lm-pin${p.approx ? ' approx' : ''}${p.site ? ' site' : ''}`, iconSize: [20, 20], iconAnchor: [10, 10],
      html: `<span class="lm-dot">${memory ? '' : sun('lm-pin-sun')}</span><span class="lm-label">${esc(p.name)}</span>`,
    });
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
      route = L.polyline(journey(chapters.length - 1), { className: 'lm-route', interactive: false, noClip: true }).addTo(map);
      done = L.polyline([], { className: 'lm-done', interactive: false, noClip: true }).addTo(map); // unclipped: whole while the camera flies
      const start = placesInOrder(chapters.length - 1)[0];
      if (film && start) traveller = L.marker(start, {
        icon: L.divIcon({ className: 'lm-traveller', iconSize: [64, 64], iconAnchor: [32, 32], html: sun('lm-traveller-sun') }),
        interactive: false, keyboard: false, zIndexOffset: 2000,
      }).addTo(map);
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
    $('.lm-related ul').replaceChildren(...related.map(r => el('li', {}, link(r), el('span', { textContent: r.why }))));
    $('.lm-card-related').replaceChildren($('.lm-card-related span'), ...related.map(link));

    const sources = $('.lm-sources');
    sources.replaceChildren(T.sources);
    s.sources.forEach((src, i) => sources.append(i ? ' · ' : '', el('a', { href: src.url, textContent: src.label, target: '_blank', rel: 'noopener' })));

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
      Object.assign(media.querySelector('img'), { width, height, src: import.meta.env.BASE_URL.replace(/\/$/, '') + c.media.src, alt: c.media.alt });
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
  const go = (i, { fromRange = false } = {}) => {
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
    cancelAnimationFrame(travelRaf);
    travelMs = 0;
    const from = before >= 0 && placesInOrder(before).at(-1), to = placesInOrder(i).at(-1);
    if (traveller && i === before + 1 && from && to && from !== to) { // the next chapter is somewhere else: travel there
      travelMs = travelFor(L.latLng(from), L.latLng(to));
      travel(journey(before), arc(from, to), travelMs);
      fly(c, travelMs / 1000);
      return;
    }
    done?.setLatLngs(journey(i));
    drawn(1);
    if (traveller && to) traveller.setLatLng(to);
    fly(c);
  };
  const pct = pos => { const first = +ui.range.min, last = +ui.range.max; return `${last > first ? (pos - first) / (last - first) * 100 : 0}%`; };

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
    ui.read.setAttribute('aria-pressed', on);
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
    go(i, { fromRange: true });
    if (!chapters[i].undated && !story.even) ui.year.textContent = digits(Math.round(v), LANG);
  });
  ui.range.addEventListener('change', () => { ui.range.value = chapters[active].pos; ui.year.textContent = chapters[active].when; });
  // Arrow keys step chapter by chapter instead of by fractions of a year.
  ui.range.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    step(d);
  });

  // ---------- open / close ----------
  const close = () => {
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
    document.dispatchEvent(new Event('motion')); // the hero and the embers behind may move again (hero3d.js, site.js)
    stopPlay(); clearTimeout(cardTimer); cancelAnimationFrame(travelRaf); dlg.classList.remove('closing');
    history.replaceState(null, '', location.pathname + location.search); // the address loses the story's link
  });

  const open = async (id, origin) => {
    story = STORIES[id];
    if (!story) return;
    if (!dlg.isConnected) document.body.append(dlg);
    const box = origin?.getBoundingClientRect(), r = box && box.bottom > 0 && box.top < innerHeight ? box : null; // the iris opens from the button, if it is in view
    dlg.style.setProperty('--ox', r ? `${r.left + r.width / 2}px` : '50%');
    dlg.style.setProperty('--oy', r ? `${r.top + r.height / 2}px` : '50%');
    stopPlay();
    clearTimeout(cardTimer);
    cancelAnimationFrame(travelRaf);
    film = !reduce && story.kind !== 'memory';
    dlg.classList.toggle('film', film);
    dlg.classList.remove('reading', 'ended');
    dlg.classList.toggle('card', film); // the title card, until the film starts
    ui.read.setAttribute('aria-pressed', 'false');
    ui.read.textContent = T.read;
    chapters = prepare(story.chapters);
    active = -1;
    fillFigure(story, id);
    dlg.classList.remove('closing');
    if (!dlg.open) { dlg.showModal(); document.dispatchEvent(new Event('motion')); } // already open when one life leads to another; the page behind rests
    history.replaceState(null, '', `#${id}`); // a link to this story, to share (see the end of this file)
    ui.panel.scrollTop = 0;
    go(0);

    const begin = () => { if (dlg.open && dlg.classList.contains('card')) play(); }; // the title card, then the film
    try {
      L = await loadLeaflet();
    } catch {
      $('.lm-offline').hidden = false;
      if (film) cardTimer = setTimeout(begin, CARD_MS); // no map: the story still plays
      return;
    }
    $('.lm-offline').hidden = true;
    if (!map) setupMap();
    map.invalidateSize();
    buildMapLayers();
    const first = active;
    active = -1;
    if (film) cardTimer = setTimeout(begin, CARD_MS);
    else setTimeout(() => go(first), reduce ? 0 : 450); // a beat on the whole life, then into the first place
  };

  // ---------- entry points: buttons that open a record ([data-open-story]), and each figure's years line ----------
  document.querySelectorAll('[data-open-story]').forEach(b => b.addEventListener('click', () => open(b.dataset.openStory, b)));
  document.querySelectorAll('[data-story]').forEach(card => {
    const s = STORIES[card.dataset.story];
    if (!s) return;
    const btn = el('button', { type: 'button', className: 'fig-enter', innerHTML: `${sun('')}<span>${esc(T.lifeMap)}</span>` });
    btn.setAttribute('aria-label', T.open(s.name));
    btn.addEventListener('click', e => { e.stopPropagation(); open(card.dataset.story, btn); });
    (card.querySelector('.yrs') || card).append(btn);
    card.classList.add('has-story');
    card.addEventListener('click', () => open(card.dataset.story, card));
  });

  // a story's own link (/#khani, /ckb/#anfal) opens it
  const fromLink = () => { const id = decodeURIComponent(location.hash.slice(1)); if (STORIES[id] && !dlg.open) open(id); };
  addEventListener('hashchange', fromLink);
  fromLink();
})();
