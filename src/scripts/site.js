import Lenis from 'lenis';
import { pageLang, tx, ui } from '../i18n/ui.js';

(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = reduce;

  // The Kurdish sun: 21 rays around a disc.
  const rays = Array.from({ length: 21 }, (_, i) => `<polygon style="--k:${i}" points="-7.2,-50 7.2,-50 0,-96" transform="rotate(${(i * 360 / 21).toFixed(3)})"/>`).join('');
  document.querySelectorAll('svg[data-sun]').forEach(s => s.insertAdjacentHTML('afterbegin', rays + '<circle r="52"/>'));

  // The Kurdish flag as an image for the cloth strips: red, white, green and the 21-ray sun.
  const flagSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><path fill="#ED2024" d="M0 0h300v67H0z"/><path fill="#fff" d="M0 67h300v66H0z"/><path fill="#278E43" d="M0 133h300v67H0z"/><g fill="#FEBD11" transform="translate(150 100) scale(.34)">${rays}<circle r="52"/></g></svg>`;
  root.style.setProperty('--flag', `url("data:image/svg+xml,${encodeURIComponent(flagSVG)}")`);
  document.querySelectorAll('.flag').forEach(f => {
    const n = +f.dataset.strips;
    f.style.setProperty('--n', n);
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.style.setProperty('--i', i);
      f.append(s);
    }
  });

  // Split the intro into words so each lights up on scroll.
  document.querySelectorAll('[data-words]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'word';
      s.textContent = w;
      el.append(s, i < words.length - 1 ? ' ' : '');
    });
  });

  // Govend: 16 dancers in a ring, the first one leads.
  const ring = document.querySelector('.ring'), tpl = document.getElementById('dancer');
  const dress = ['var(--red)', 'var(--gold)', 'var(--green)', '#e9dcc4'];
  for (let i = 0; i < 16; i++) {
    const d = tpl.content.firstElementChild.cloneNode(true);
    d.style.setProperty('--i', i);
    d.style.setProperty('--c', dress[i % 4]);
    if (i === 0) d.classList.add('lead');
    ring.append(d);
  }

  // Figures gallery: tabs, with selection following focus. The rail is a focusgroup where supported;
  // elsewhere the same roving focus and arrow keys are done here.
  const figRail = document.querySelector('.fig-rail'), figStage = document.querySelector('.fig-stage');
  const figTabs = [...figRail.children], figPanels = [...figStage.children];
  const nativeFocusgroup = Object.hasOwn(HTMLElement.prototype, 'focusGroup');
  let figShown = 0;
  const showFigure = (i, animate = true) => {
    if (i === figShown || i < 0) return;
    figShown = i;
    const update = () => figTabs.forEach((tab, k) => {
      const on = k === i, panel = figPanels[k];
      tab.ariaSelected = on;
      tab.toggleAttribute('focusgroupstart', on);
      if (!nativeFocusgroup) tab.tabIndex = on ? 0 : -1;
      panel.hidden = on ? false : 'until-found';
      if (on && !panel.querySelector('button')) panel.tabIndex = 0; else panel.removeAttribute('tabindex');
    });
    if (animate && !reduce && 'startViewTransition' in Element.prototype) figStage.startViewTransition(update).ready.catch(() => {});
    else update();
    figTabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
  };
  figTabs.forEach((tab, k) => ['focus', 'click'].forEach(type => tab.addEventListener(type, () => showFigure(k))));
  const figStep = d => showFigure((figShown + d + figTabs.length) % figTabs.length);
  document.querySelector('.fig-prev').addEventListener('click', () => figStep(-1));
  document.querySelector('.fig-next').addEventListener('click', () => figStep(1));
  // Find-in-page opened another figure: follow it without animating.
  figStage.addEventListener('beforematch', e => showFigure(figPanels.indexOf(e.target), false));
  if (!nativeFocusgroup) {
    figTabs.forEach((tab, k) => { tab.tabIndex = k === 0 ? 0 : -1; });
    figRail.addEventListener('keydown', e => {
      const k = figTabs.indexOf(document.activeElement), n = figTabs.length;
      const to = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, Home: 0, End: n - 1 }[e.key];
      if (k < 0 || to === undefined) return;
      e.preventDefault();
      figTabs[(to + n) % n].focus();
    });
  }

  // Section headings rise word by word (the hero and pinned scenes animate their own text).
  document.querySelectorAll('h2.reveal:not(.piroz), h3.reveal').forEach(h => {
    h.classList.replace('reveal', 'rise-words');
    const texts = [];
    const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) texts.push(walk.currentNode);
    let k = 0;
    texts.forEach(t => {
      const frag = document.createDocumentFragment();
      t.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (!part.trim()) return frag.append(part);
        const mask = document.createElement('span'), word = document.createElement('span');
        mask.className = 'mw';
        word.textContent = part;
        word.style.setProperty('--wi', k++);
        mask.append(word);
        frag.append(mask);
      });
      t.replaceWith(frag);
    });
  });

  // Word cards flip to Sorani.
  document.querySelectorAll('.wcard').forEach(b => b.addEventListener('click', () => b.classList.toggle('flip')));

  // Script morph: Latin, Arabic-based, Cyrillic.
  const morph = document.querySelectorAll('.morph span');
  let mi = 0;
  setInterval(() => {
    if (paused) return;
    morph[mi].classList.remove('on');
    mi = (mi + 1) % morph.length;
    morph[mi].classList.add('on');
  }, 2600);

  // Newroz embers.
  const cv = document.getElementById('embers'), g = cv.getContext('2d');
  let W = 0, H = 0, raf = 0, onScreen = false;
  const embers = [];
  const spawn = p => Object.assign(p, {
    x: Math.random() * W, y: H + 10, r: .8 + Math.random() * 2.2, vy: .5 + Math.random() * 1.3,
    vx: (Math.random() - .5) * .5, life: 0, max: 180 + Math.random() * 260, hue: 18 + Math.random() * 28
  });
  const size = () => {
    const d = Math.min(devicePixelRatio, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
  };
  const frame = () => {
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    for (const p of embers) {
      p.life++;
      p.y -= p.vy;
      p.x += p.vx + Math.sin(p.life / 25 + p.hue) * .35;
      const a = Math.sin(Math.PI * Math.min(p.life / p.max, 1));
      g.fillStyle = `hsla(${p.hue},100%,60%,${a * .12})`;
      g.beginPath(); g.arc(p.x, p.y, p.r * 5, 0, 7); g.fill();
      g.fillStyle = `hsla(${p.hue + 15},100%,72%,${a})`;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
      if (p.life >= p.max) spawn(p);
    }
  };
  const loop = () => { frame(); raf = requestAnimationFrame(loop); };
  const syncEmbers = () => { cancelAnimationFrame(raf); if (onScreen && !paused && !document.querySelector('dialog[open]')) raf = requestAnimationFrame(loop); };
  size();
  for (let i = 0; i < 150; i++) {
    const p = spawn({});
    p.y = Math.random() * H;
    p.life = Math.random() * p.max;
    embers.push(p);
  }
  frame();
  addEventListener('resize', () => { size(); frame(); });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; syncEmbers(); }).observe(cv);

  // WCAG 2.2.2: ambient motion needs a visible pause control. Reduced-motion users start paused.
  const btn = document.getElementById('motion');
  const setPaused = v => {
    paused = v;
    root.classList.toggle('paused', v);
    btn.textContent = v ? ui().playMotion : ui().pauseMotion;
    syncEmbers();
    document.dispatchEvent(new Event('motion')); // the 3D hero (hero3d.js) holds still or flies on
  };
  btn.addEventListener('click', () => setPaused(!paused));
  setPaused(paused);
  document.addEventListener('motion', syncEmbers); // a life map opened or closed (life-map.js)

  // Kurdish songs. Put the audio files in public/songs/ and list them here in play order, e.g.
  // { title: { en: 'Song title', ckb: '…', ar: '…' }, artist: { en: 'Singer', ckb: '…', ar: '…' }, src: '/songs/song-title.mp3' },
  const SONGS = [ // words by Piramerd; credited in the footer
    { title: { en: 'Newroz', ckb: 'نەورۆز', ar: 'نوروز' }, artist: { en: 'Hasan Zirak', ckb: 'حەسەن زیرەک', ar: 'حسن زيرك' }, src: '/songs/hasan-zirak-newroz.mp3' },
  ].map(s => ({ ...s, title: tx(s.title, pageLang()), artist: tx(s.artist, pageLang()) }));
  const player = document.querySelector('.player'), audioEl = document.getElementById('audio'), list = player.querySelector('.tracklist');
  const playBtn = document.getElementById('play'), seek = document.getElementById('seek');
  const npTitle = document.getElementById('np-title'), npArtist = document.getElementById('np-artist');
  let cur = 0;
  const load = i => {
    cur = (i + SONGS.length) % SONGS.length;
    const s = SONGS[cur];
    audioEl.src = import.meta.env.BASE_URL.replace(/\/$/, '') + s.src; // the site's base path (GitHub Pages)
    npTitle.textContent = s.title;
    npArtist.textContent = s.artist;
    list.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-current', k === cur));
  };
  const playAt = i => { load(i); audioEl.play().catch(() => {}); };
  SONGS.forEach((s, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${s.title} · ${s.artist}`;
    b.addEventListener('click', () => playAt(i));
    li.append(b);
    list.append(li);
  });
  if (SONGS.length) load(0);
  else {
    list.replaceChildren(Object.assign(document.createElement('li'), { className: 'empty', textContent: ui().songsSoon }));
    player.querySelectorAll('button, input').forEach(c => { c.disabled = true; });
  }
  playBtn.addEventListener('click', () => audioEl.paused ? audioEl.play().catch(() => {}) : audioEl.pause());
  document.getElementById('prev').addEventListener('click', () => playAt(cur - 1));
  document.getElementById('next').addEventListener('click', () => playAt(cur + 1));
  audioEl.addEventListener('play', () => { player.classList.add('playing'); playBtn.setAttribute('aria-label', ui().pause); });
  audioEl.addEventListener('pause', () => { player.classList.remove('playing'); playBtn.setAttribute('aria-label', ui().play); });
  audioEl.addEventListener('ended', () => playAt(cur + 1));
  audioEl.addEventListener('timeupdate', () => { if (audioEl.duration) seek.value = audioEl.currentTime / audioEl.duration * 100; });
  seek.addEventListener('input', () => { if (audioEl.duration) audioEl.currentTime = seek.value / 100 * audioEl.duration; });
  audioEl.addEventListener('error', () => { if (SONGS.length) npArtist.textContent = ui().cantFind(SONGS[cur].src); });

  // The language switcher: the visitor's choice is remembered, and wins over the browser's language (the page head)
  document.querySelectorAll('.langs a').forEach(a => a.addEventListener('click', () => { try { localStorage.setItem('kh-lang', a.dataset.lang); } catch {} }));

  // Chapter rail: highlight the chapter crossing the middle of the screen; hidden over the hero.
  const railLinks = [...document.querySelectorAll('.rail a')];
  const chapterIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) railLinks.forEach(a => a.setAttribute('aria-current', a.hash === '#' + e.target.id));
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  [document.getElementById('top'), ...railLinks.map(a => document.querySelector(a.hash))].forEach(s => chapterIO.observe(s));

  // Smooth, weighted scrolling (skipped for reduced motion).
  if (!reduce) {
    const lenis = new Lenis({ lerp: .1 });
    // "Begin the journey" glides down to the first chapter (through the whole sunrise where the drawn hero scrolls).
    document.querySelector('.cue').addEventListener('click', e => {
      e.preventDefault();
      lenis.scrollTo('#land', { duration: document.documentElement.classList.contains('webgl') ? 1.6 : 7, easing: t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2 });
    });
    const tick = t => { lenis.raf(t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  // 3D Zagros in the hero: loaded separately, only where WebGL 2 works. The drawn mountains stay otherwise.
  if (document.documentElement.classList.contains('webgl')) { // set in the page head
    import('./hero3d.js')
      .then(m => m.startHero(document.querySelector('.stage'), { reduce }))
      .catch(err => { document.documentElement.classList.remove('webgl'); console.warn('3D hero unavailable, keeping the drawn mountains:', err); });
  }

  // Photos tilt toward the pointer.
  if (!reduce && matchMedia('(pointer: fine)').matches) {
    // Hero depth: nearer mountain layers move further against the pointer.
    const stage = document.querySelector('.stage');
    stage.addEventListener('pointermove', e => {
      if (stage.closest('.has-3d')) return; // the 3D hero has replaced them
      stage.style.setProperty('--px', (e.clientX / innerWidth - .5) * 2);
      stage.style.setProperty('--py', (e.clientY / innerHeight - .5) * 2);
    });
    document.querySelectorAll('.tilt').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 10}deg`);
        el.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - .5) * -10}deg`);
      });
      el.addEventListener('pointerleave', () => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
    });
  }

  // Self-check: Sorani text is marked right-to-left, every sun has its 21 rays.
  console.assert([...document.querySelectorAll('[lang="ckb"]')].every(e => e.dir === 'rtl'), 'Sorani text missing dir="rtl"');
  console.assert(SONGS.every(s => s.title && s.artist && s.src), 'each song needs a title, artist and src');
  console.assert(figTabs.length === figPanels.length && figPanels.every(p => p.matches('[role="tabpanel"]')), 'gallery: one tab per figure panel');
  console.assert([...document.querySelectorAll('.flag')].every(f => f.children.length === +f.dataset.strips), 'flag strips missing');
  console.assert([...document.querySelectorAll('svg[data-sun]')].every(s => s.querySelectorAll('polygon').length === 21), 'Kurdish sun needs 21 rays');
})();
