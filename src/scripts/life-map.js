/* Life map: a figure's life told as places on a map, chapters in a panel and a year timeline.
 * Opened from the figures gallery (any [data-story] element). Content: src/data/life-stories.js.
 * Leaflet is a separate chunk loaded the first time a map opens, so the page itself stays light. */
import { LIFE_STORIES as STORIES } from '../data/life-stories.js';

(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP_MS = 6500; // guided tour: time on each chapter
  const CERTAINTY = { documented: 'Documented', approximate: 'Approximate', disputed: 'Disputed' };
  const KIND = { leader: 'Leader', poet: 'Poet', scholar: 'Writer & thinker' };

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
      <p class="lm-eyebrow">Life map <span lang="ckb" dir="rtl">نەخشەی ژیان</span></p>
      <div class="lm-actions">
        <button type="button" class="lm-btn lm-play" autofocus>Play story</button>
        <button type="button" class="lm-btn lm-close" aria-label="Close life map"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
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
        <figure class="lm-media" hidden><img alt=""><figcaption></figcaption></figure>
        <p class="lm-cert"></p>
      </article>
      <div class="lm-steps">
        <button type="button" class="lm-btn lm-prev" aria-label="Previous chapter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg></button>
        <span class="lm-count"></span>
        <button type="button" class="lm-btn lm-next" aria-label="Next chapter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
      </div>
      <details class="lm-works"><summary>Works</summary><ul></ul></details>
      <p class="lm-sources"></p>
      <p class="lm-offline" hidden>The map tiles need an internet connection. The story still works: use the chapter buttons and the timeline.</p>
    </aside>
    <div class="lm-timeline">
      <output class="lm-year"></output>
      <div class="lm-track">
        <div class="lm-ticks" aria-hidden="true"></div>
        <div class="lm-ends" aria-hidden="true"><span></span><span></span></div>
        <input type="range" class="lm-range" aria-label="Move through the years">
      </div>
    </div>`;
  const $ = s => dlg.querySelector(s);
  const ui = {
    mapEl: $('.lm-map'), panel: $('.lm-panel'), timeline: $('.lm-timeline'), chapter: $('.lm-chapter'),
    play: $('.lm-play'), prev: $('.lm-prev'), next: $('.lm-next'), count: $('.lm-count'),
    range: $('.lm-range'), year: $('.lm-year'), ticks: $('.lm-ticks'), ends: dlg.querySelectorAll('.lm-ends span'),
  };

  let L, map, story, chapters = [], markers = {}, route, done, active = -1, timer = 0, bounds;

  // ---------- data ----------
  // Undated chapters sit evenly between their dated neighbours on the timeline.
  const prepare = list => {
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
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    // OpenTopoMap: relief shading and contours, so the mountains read. Free with attribution, no API key.
    L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      subdomains: 'abc', maxZoom: 17,
      attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM · Style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
    }).addTo(map);
  };

  // How much of the map the panel and timeline cover, so the active place lands in the open part.
  const covered = () => {
    const m = ui.mapEl.getBoundingClientRect(), p = ui.panel.getBoundingClientRect(), t = ui.timeline.getBoundingClientRect();
    return {
      left: p.top < m.bottom - 40 && p.right < m.left + m.width * 0.7 ? p.right - m.left : 0,
      bottom: t.top > m.top && t.top < m.bottom ? m.bottom - t.top : 0,
    };
  };

  const fly = c => {
    if (!map) return;
    const cov = covered(), p = c.place && story.places[c.place];
    if (!p) {
      map.flyToBounds(bounds, { paddingTopLeft: [cov.left + 50, 90], paddingBottomRight: [60, cov.bottom + 50], maxZoom: 7, animate: !reduce });
      return;
    }
    const z = p.zoom ?? 7.5;
    const center = map.unproject(map.project(p.at, z).add([-cov.left / 2, cov.bottom / 2]), z);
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
    const path = done.getElement();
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
    Object.values(markers).forEach(m => m.remove());
    route?.remove();
    done?.remove();
    markers = {};
    const used = [...new Set(chapters.map(c => c.place).filter(Boolean))];
    used.forEach(pid => {
      const p = story.places[pid];
      const icon = L.divIcon({
        className: 'lm-pin' + (p.approx ? ' approx' : ''), iconSize: [20, 20], iconAnchor: [10, 10],
        html: `<span class="lm-dot">${sun('lm-pin-sun')}</span><span class="lm-label">${esc(p.name)}</span>`,
      });
      markers[pid] = L.marker(p.at, { icon, keyboard: true, title: p.name, riseOnHover: true })
        .on('click', () => { stopPlay(); go(nextChapterAt(pid)); })
        .addTo(map);
    });
    route = L.polyline(placesInOrder(chapters.length - 1), { className: 'lm-route', interactive: false }).addTo(map);
    done = L.polyline([], { className: 'lm-done', interactive: false }).addTo(map);
    bounds = used.length === 1
      ? L.latLng(story.places[used[0]].at).toBounds(400000) // a single place: show 400 km around it
      : L.latLngBounds(used.map(pid => story.places[pid].at));
    const cov = covered();
    map.fitBounds(bounds, { paddingTopLeft: [cov.left + 50, 90], paddingBottomRight: [60, cov.bottom + 50], animate: false });
  };

  // ---------- panel + timeline ----------
  const fillFigure = s => {
    $('.lm-ku').textContent = s.ku || '';
    $('#lm-name').textContent = s.name;
    $('.lm-meta').textContent = [s.native, s.years, s.role].filter(Boolean).join(' · ');
    $('.lm-intro').textContent = s.intro || '';
    dlg.dataset.kind = s.kind || 'poet';
    $('.lm-eyebrow').firstChild.textContent = `${KIND[s.kind] || 'Life'} · life map `;

    const works = $('.lm-works');
    works.hidden = !s.works?.length;
    works.querySelector('ul').replaceChildren(...(s.works || []).map(w =>
      el('li', {}, el('b', { textContent: w.title }), w.when ? ` (${w.when})` : '', w.note ? el('span', { textContent: ` ${w.note}` }) : '')));

    const sources = $('.lm-sources');
    sources.replaceChildren('Sources: ');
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
    place.replaceChildren(el('b', { textContent: c.type }), p ? p.name : 'Place not recorded');
    if (p?.approx) place.append(el('span', { className: 'lm-approx', textContent: ' · approximate location' }));
    $('.lm-text').textContent = c.text;
    $('.lm-context').textContent = c.context || '';

    const media = $('.lm-media');
    media.hidden = !c.media;
    if (c.media) {
      Object.assign(media.querySelector('img'), { src: c.media.src, alt: c.media.alt || '' });
      media.querySelector('figcaption').textContent = [c.media.caption, c.media.credit].filter(Boolean).join(' · ');
    }

    const cert = $('.lm-cert');
    cert.dataset.c = c.certainty;
    const src = story.sources[c.src ?? 0];
    cert.replaceChildren(el('b', { textContent: CERTAINTY[c.certainty] }),
      el('span', { textContent: [c.note, p?.note].filter(Boolean).join(' ') }),
      src ? el('a', { href: src.url, textContent: src.label, target: '_blank', rel: 'noopener' }) : '');

    ui.count.textContent = `${i + 1} / ${chapters.length}`;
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
    Object.entries(markers).forEach(([pid, m]) => {
      const node = m.getElement();
      node?.classList.toggle('on', pid === c.place);
      node?.classList.toggle('seen', chapters.slice(0, i).some(x => x.place === pid));
      m.setZIndexOffset(pid === c.place ? 1000 : 0);
    });
    done.setLatLngs(placesInOrder(i));
    fly(c);
    map.once('moveend', drawRoute);
  };

  // ---------- guided tour ----------
  const stopPlay = () => {
    clearTimeout(timer);
    timer = 0;
    dlg.classList.remove('playing');
    ui.play.textContent = 'Play story';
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
    ui.play.textContent = 'Pause story';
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
    if (!chapters[i].undated) ui.year.textContent = Math.round(v);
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
    const r = origin?.getBoundingClientRect();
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

  // ---------- entry points: each figure's years line in the gallery ([data-story]) ----------
  document.querySelectorAll('[data-story]').forEach(card => {
    const s = STORIES[card.dataset.story];
    if (!s) return;
    const btn = el('button', { type: 'button', className: 'fig-enter', innerHTML: `${sun('')}<span>Life map</span>` });
    btn.setAttribute('aria-label', `Open the life map of ${s.name}`);
    btn.addEventListener('click', e => { e.stopPropagation(); open(card.dataset.story, btn); });
    (card.querySelector('.yrs') || card).append(btn);
    card.classList.add('has-story');
    card.addEventListener('click', () => open(card.dataset.story, card));
  });

  window.LifeMap = { open };

  // Self-check of the content: places exist, uncertainty is explained, chapters run in date order.
  Object.entries(STORIES).forEach(([id, s]) => {
    console.assert(s.sources?.length, `${id}: needs sources`);
    let last = -Infinity;
    s.chapters.forEach((c, i) => {
      console.assert(!c.place || s.places[c.place], `${id} chapter ${i}: unknown place "${c.place}"`);
      console.assert(CERTAINTY[c.certainty], `${id} chapter ${i}: certainty must be documented, approximate or disputed`);
      console.assert(c.certainty === 'documented' || c.note, `${id} chapter ${i}: explain the uncertainty in a note`);
      console.assert(s.sources[c.src ?? 0], `${id} chapter ${i}: unknown source index`);
      if (typeof c.year === 'number') { console.assert(c.year >= last, `${id} chapter ${i}: out of date order`); last = c.year; }
    });
  });
})();
