/* Life map: a figure's life told as places on a map, chapters in a panel and a year timeline.
 * Opened from the figures gallery (any [data-story] element). Content: src/data/life-stories.js.
 * The same dialog tells the Memory chapter's records (kind 'memory', src/data/memory-stories.js), opened from
 * [data-open-story] buttons: no journey line, lights that dim once their date passes, documented transfers, and
 * soft approximate areas for each stage.
 * Leaflet is a separate chunk loaded the first time a map opens, so the page itself stays light. */
import { LIFE_STORIES } from '../data/life-stories.js';
import { MEMORY_STORIES } from '../data/memory-stories.js';
import { digits, localize, pageLang, typeName, ui as texts } from '../i18n/ui.js';

const LANG = pageLang(), T = texts().map; // the page's language, and the dialog's texts in it
const STORIES = localize({ ...LIFE_STORIES, ...MEMORY_STORIES }, LANG); // every { en, ckb, ar } as its text in LANG

(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP_MS = 6500; // guided tour: time on each chapter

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
      </header>
      <article class="lm-chapter" aria-live="polite">
        <p class="lm-ghost" lang="ckb" dir="rtl" aria-hidden="true"></p>
        <p class="lm-when"></p>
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
    play: $('.lm-play'), prev: $('.lm-prev'), next: $('.lm-next'), count: $('.lm-count'),
    range: $('.lm-range'), year: $('.lm-year'), ticks: $('.lm-ticks'), ends: dlg.querySelectorAll('.lm-ends span'),
  };

  let L, map, story, chapters = [], markers = {}, route, done, active = -1, timer = 0, bounds;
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
    const beside = p.top < m.bottom - 40 && p.width < m.width * 0.7;
    return {
      left: beside && p.right < m.left + m.width * 0.7 ? p.right - m.left : 0,
      right: beside && p.left > m.left + m.width * 0.3 ? m.right - p.left : 0,
      bottom: t.top > m.top && t.top < m.bottom ? m.bottom - t.top : 0,
    };
  };

  const fly = c => {
    if (!map) return;
    const cov = covered(), p = c.place && story.places[c.place];
    if (!p) {
      map.flyToBounds(bounds, { paddingTopLeft: [cov.left + 50, 90], paddingBottomRight: [cov.right + 60, cov.bottom + 50], maxZoom: 7, animate: !reduce });
      return;
    }
    const z = p.zoom ?? 7.5;
    const center = map.unproject(map.project(p.at, z).add([(cov.right - cov.left) / 2, cov.bottom / 2]), z);
    map.flyTo(center, z, { animate: !reduce, duration: reduce ? 0 : undefined });
  };

  const placesInOrder = upto => {
    const pts = [];
    chapters.slice(0, upto + 1).forEach(c => {
      const at = c.place && story.places[c.place].at;
      if (at && pts.at(-1) !== at) pts.push(at);
    });
    return pts;
  };

  // Draw the travelled route in, once the camera has arrived.
  const drawRoute = () => {
    const path = done?.getElement();
    if (!path || reduce) return;
    const len = path.getTotalLength();
    Object.assign(path.style, { transition: 'none', strokeDasharray: len, strokeDashoffset: len });
    path.getBoundingClientRect();
    Object.assign(path.style, { transition: 'stroke-dashoffset 1.4s ease', strokeDashoffset: 0 });
    setTimeout(() => Object.assign(path.style, { transition: '', strokeDasharray: '', strokeDashoffset: '' }), 1500);
  };

  const nextChapterAt = pid => {
    const at = chapters.flatMap((c, i) => c.place === pid ? [i] : []);
    return chapters[active]?.place === pid ? at[(at.indexOf(active) + 1) % at.length] : at[0];
  };

  const buildMapLayers = () => {
    [...Object.values(markers), route, done, ...[...marks, ...lines, ...areas].map(x => x.layer)].forEach(x => x?.remove());
    markers = {};
    route = done = null;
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
      route = L.polyline(placesInOrder(chapters.length - 1), { className: 'lm-route', interactive: false }).addTo(map);
      done = L.polyline([], { className: 'lm-done', interactive: false }).addTo(map);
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
  const fillFigure = s => {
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

  const fillChapter = (c, i) => {
    const p = c.place && story.places[c.place];
    $('.lm-ghost').textContent = p?.ku || '';
    $('.lm-when').textContent = c.when;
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
    active = i;
    const c = chapters[i];
    fillChapter(c, i);
    [...ui.ticks.children].forEach((t, k) => { t.classList.toggle('on', k === i); t.classList.toggle('seen', k < i); });
    const first = +ui.range.min, last = +ui.range.max;
    ui.ticks.style.setProperty('--p', `${last > first ? (c.pos - first) / (last - first) * 100 : 0}%`);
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
    done?.setLatLngs(placesInOrder(i));
    fly(c);
    map.once('moveend', drawRoute);
  };

  // ---------- guided tour ----------
  const stopPlay = () => {
    clearTimeout(timer);
    timer = 0;
    dlg.classList.remove('playing');
    ui.play.textContent = T.play;
  };
  const playNext = () => {
    timer = setTimeout(() => {
      if (active >= chapters.length - 1) return stopPlay();
      go(active + 1);
      playNext();
    }, STEP_MS);
  };
  ui.play.addEventListener('click', () => {
    if (timer) return stopPlay();
    if (active >= chapters.length - 1) go(0);
    dlg.classList.add('playing');
    ui.play.textContent = T.pause;
    playNext();
  });

  ui.prev.addEventListener('click', () => { stopPlay(); go(active - 1); });
  ui.next.addEventListener('click', () => { stopPlay(); go(active + 1); });

  // Scrubbing shows the year under the thumb and jumps to the chapter it has reached.
  ui.range.addEventListener('input', () => {
    stopPlay();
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
    stopPlay();
    go(active + d);
  });

  // ---------- open / close ----------
  const close = () => {
    stopPlay();
    if (reduce) return dlg.close();
    dlg.classList.add('closing');
    setTimeout(() => dlg.close(), 480); // not animationend: it never fires when motion is reduced
  };
  $('.lm-close').addEventListener('click', close);
  dlg.addEventListener('close', () => { stopPlay(); dlg.classList.remove('closing'); });

  const open = async (id, origin) => {
    story = STORIES[id];
    if (!story) return;
    if (!dlg.isConnected) document.body.append(dlg);
    const box = origin?.getBoundingClientRect(), r = box && box.bottom > 0 && box.top < innerHeight ? box : null; // the iris opens from the button, if it is in view
    dlg.style.setProperty('--ox', r ? `${r.left + r.width / 2}px` : '50%');
    dlg.style.setProperty('--oy', r ? `${r.top + r.height / 2}px` : '50%');
    stopPlay();
    chapters = prepare(story.chapters);
    active = -1;
    fillFigure(story);
    dlg.classList.remove('closing');
    dlg.showModal();
    ui.panel.scrollTop = 0;
    go(0);

    try {
      L = await loadLeaflet();
    } catch {
      $('.lm-offline').hidden = false;
      return;
    }
    $('.lm-offline').hidden = true;
    if (!map) setupMap();
    map.invalidateSize();
    buildMapLayers();
    const first = active;
    active = -1;
    setTimeout(() => go(first), reduce ? 0 : 450); // a beat on the whole life, then into the first place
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
})();
