/* Die Plaasdam demo: one scroll/frame loop, brick loader, festoon lights switch,
   hanging tin letters, brick-bond photo reveals, photos pegged on a wire, the hall planner. */
(function () {
  'use strict';
  const D = document, H = D.documentElement;
  const $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PHONE = matchMedia('(max-width: 760px)'); // the one breakpoint, same as the CSS
  const TZ_NIGHT = () => { const h = +new Intl.DateTimeFormat('en-ZA', { hour: 'numeric', hour12: false, timeZone: 'Africa/Johannesburg' }).format(new Date()); return h >= 18 || h < 6; };
  let tier = 'high';
  let hall = null, sky = null;
  const isNight = () => H.dataset.theme === 'night';

  /* ================= loader: a brick course laid while everything loads ================= */
  const loader = $('#loader'), wall = $('#loaderWall'), pctEl = $('#loaderPct');
  const lg = wall.getContext('2d');
  let LW = 0, LH = 0, LD = 1, bricks = [], grain = null, bw = 0, bh = 0;
  function brickColour(r) {
    const pal = [[171, 86, 54], [186, 101, 62], [158, 76, 48], [196, 118, 74], [146, 70, 46], [178, 94, 68]];
    const p = pal[(r * pal.length) | 0], k = 0.88 + ((r * 977) % 1) * 0.22;
    return [p[0] * k | 0, p[1] * k | 0, p[2] * k | 0];
  }
  // a face brick drawn once: mottled clay, speckle, burnt patches, worn arrises
  function brickSprite(w, h, c) {
    const cv = D.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(h);
    const g = cv.getContext('2d'), R = Math.random;
    const [r, gg, bb] = c;
    g.fillStyle = `rgb(${r},${gg},${bb})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { // clay mottling
      const x = R() * w, y = R() * h, rad = h * (0.3 + R() * 1.1), d = R() < 0.5 ? -1 : 1, k = 10 + R() * 26;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${d > 0 ? '236,160,110' : '90,36,20'},${(k / 255).toFixed(3)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    if (R() < 0.45) { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(R() * 0.5, 'rgba(60,24,14,0)'); gr.addColorStop(1, 'rgba(60,24,14,.35)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } // burnt end
    for (let i = 0; i < w * h / 26; i++) { // speckle and pits
      g.fillStyle = R() < 0.6 ? `rgba(50,20,10,${(0.08 + R() * 0.22).toFixed(2)})` : `rgba(255,220,180,${(0.05 + R() * 0.15).toFixed(2)})`;
      const s = LD * (0.4 + R() * 1.1); g.fillRect(R() * w, R() * h, s, s);
    }
    const sh = g.createLinearGradient(0, 0, 0, h); // light from above, face falls away at the bottom
    sh.addColorStop(0, 'rgba(255,238,210,.22)'); sh.addColorStop(0.18, 'rgba(255,238,210,0)'); sh.addColorStop(0.75, 'rgba(40,16,8,0)'); sh.addColorStop(1, 'rgba(40,16,8,.32)');
    g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out'; // worn, slightly chipped arrises
    for (let i = 0; i < 7; i++) { const x = R() < 0.5 ? R() * 3 * LD : w - R() * 3 * LD, y = R() * h; g.beginPath(); g.arc(x, y, LD * (0.6 + R() * 1.4), 0, 7); g.fill(); }
    for (let i = 0; i < 9; i++) { const x = R() * w, y = R() < 0.5 ? 0 : h; g.beginPath(); g.arc(x, y, LD * (0.5 + R() * 1.3), 0, 7); g.fill(); }
    return cv;
  }
  let mortarPat = null;
  function sizeWall() {
    LD = Math.min(window.devicePixelRatio || 1, 3); // real screen pixels, so edges stay sharp
    LW = wall.width = Math.round(innerWidth * LD); LH = wall.height = Math.round(innerHeight * LD);
    bw = clamp(innerWidth * 0.17, 66, 128) * LD; bh = bw * 0.32;
    const rows = 3, y0 = LH * 0.66, j = 3 * LD;
    bricks = [];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * bw / 2;
      for (let x = -off; x < LW; x += bw) bricks.push({ x, y: y0 - r * bh, img: brickSprite(bw - j, bh - j, brickColour(Math.random())), t0: -1 });
    }
    grain = D.createElement('canvas'); grain.width = grain.height = 160;
    const g = grain.getContext('2d'), id = g.createImageData(160, 160);
    for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255 | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 20; }
    g.putImageData(id, 0, 0);
    const m = D.createElement('canvas'); m.width = m.height = 64; const mg = m.getContext('2d');
    mg.fillStyle = '#c9bca3'; mg.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 700; i++) { mg.fillStyle = Math.random() < 0.5 ? 'rgba(90,80,60,.25)' : 'rgba(250,240,220,.3)'; mg.fillRect(Math.random() * 64, Math.random() * 64, 1, 1); }
    mortarPat = lg.createPattern(m, 'repeat');
  }
  function paintWall(t, laid) {
    const g = lg;
    // limewash wall with raking afternoon light that drifts slowly
    g.fillStyle = '#EDE3D1'; g.fillRect(0, 0, LW, LH);
    const lx = LW * (0.25 + 0.08 * Math.sin(t / 5200)), ly = LH * (0.1 + 0.04 * Math.cos(t / 6100));
    const gr = g.createRadialGradient(lx, ly, 0, lx, ly, Math.max(LW, LH) * 0.95);
    gr.addColorStop(0, 'rgba(255,246,226,.95)'); gr.addColorStop(0.45, 'rgba(250,232,200,.35)'); gr.addColorStop(1, 'rgba(120,90,60,.22)');
    g.fillStyle = gr; g.fillRect(0, 0, LW, LH);
    const n = bricks.length, j = 3 * LD;
    // mortar first: each brick sits in its own bed and joints, so the course reads as laid, not floating
    for (let i = 0; i < n; i++) {
      const b = bricks[i];
      if (i < laid && b.t0 < 0) b.t0 = t;
      if (b.t0 < 0) continue;
      const k = clamp((t - b.t0) / 420, 0, 1);
      g.globalAlpha = clamp(k * 3, 0, 1); g.fillStyle = mortarPat; g.fillRect(b.x - j * 0.5, b.y - j * 0.5, bw, bh); g.globalAlpha = 1;
    }
    for (let i = 0; i < n; i++) {
      const b = bricks[i];
      if (b.t0 < 0) continue;
      const k = clamp((t - b.t0) / 420, 0, 1), e = 1 - Math.pow(1 - k, 3);
      const y = b.y - (1 - e) * bh * 1.8;
      g.globalAlpha = e;
      g.fillStyle = 'rgba(60,30,15,.22)'; g.fillRect(b.x + j * 0.4, y + j * 1.2 + (1 - e) * bh * 0.6, bw - j, bh - j); // cast shadow, tightens as it lands
      g.drawImage(b.img, b.x, y);
      g.globalAlpha = 1;
    }
    // grain over everything, nudged every frame
    g.globalAlpha = 0.9; g.fillStyle = g.createPattern(grain, 'repeat');
    g.save(); g.translate((t * 7) % 160, (t * 3) % 160); g.fillRect(-160, -160, LW + 320, LH + 320); g.restore();
    g.globalAlpha = 1;
  }

  // everything the experience needs: every image (lazy ones too), the fonts, the 3D hall
  const jobs = [];
  const decodeImg = img => new Promise(res => {
    const done = () => { const d = img.decode ? img.decode().catch(() => {}) : Promise.resolve(); Promise.race([d, new Promise(r => setTimeout(r, 4000))]).then(res); };
    if (img.complete) done(); else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', res, { once: true }); }
  });
  const seen = new Set();
  $$('img').forEach(img => { if (!img.getAttribute('src')) return; const s = img.currentSrc || img.src; if (!s || seen.has(s)) return; seen.add(s); img.loading = 'eager'; jobs.push(decodeImg(img)); });
  jobs.push(D.fonts ? D.fonts.ready : Promise.resolve());
  let doneN = 0;
  const total = () => jobs.length;
  jobs.forEach(p => p.then(() => doneN++));

  // the hall is built during the loader so it never pops in later
  const stage = $('#stage');
  const hallJob = (window.PlaasHall ? window.PlaasHall.create($('#hallCanvas'), stage) : Promise.reject(new Error('no hall')))
    .then(h => { hall = h; })
    .catch(err => { stage.dataset['3d'] = 'off'; console.info('Hall 3D not available:', err && err.message); });
  jobs.push(hallJob); hallJob.then(() => doneN++);

  sizeWall();
  let shown = 0, t0 = performance.now(), loaderDone = false;
  function loaderFrame(t) {
    if (loaderDone) return;
    const real = doneN / total();
    const minT = clamp((t - t0) / 1800, 0, 1); // at least ~1.8 s, so the wall is actually laid
    const goal = Math.min(real, minT);
    shown += (goal - shown) * 0.09;
    if (goal >= 1 && shown > 0.995) shown = 1;
    pctEl.textContent = Math.round(shown * 100);
    paintWall(t, Math.round(shown * bricks.length));
    if (shown >= 1 && t - t0 > 1800) { loaderDone = true; holdAndProbe(t); return; }
    if (t - t0 > 60000) { loaderDone = true; finishLoader(); return; } // safety net for broken connections only
    requestAnimationFrame(loaderFrame);
  }
  requestAnimationFrame(loaderFrame);
  addEventListener('resize', () => { if (!loaderDone) sizeWall(); });

  // speed tier: measured only after everything has decoded
  function holdAndProbe(tStart) {
    const frames = []; let prev = tStart;
    function f(t) {
      frames.push(t - prev); prev = t;
      paintWall(t, bricks.length);
      if (t - tStart < 650) return requestAnimationFrame(f);
      frames.sort((a, b) => a - b);
      const med = frames[frames.length >> 1] || 16;
      const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
      const save = navigator.connection && navigator.connection.saveData;
      tier = (med > 34 || mem <= 2 || save) ? 'low' : (med > 22 || cores <= 4) ? 'mid' : 'high';
      H.dataset.tier = tier;
      if (hall) hall.setTier(tier);
      if (sky) sky.setScale(tier === 'low' ? 0.34 : 0.5);
      finishLoader();
    }
    requestAnimationFrame(f);
  }

  // exit: the wall drops away brick by brick, bottom rows first
  function finishLoader() {
    loader.classList.add('is-out');
    H.removeAttribute('data-loading');
    const snap = D.createElement('canvas'); snap.width = LW; snap.height = LH;
    setTimeout(() => {
      paintWall(performance.now(), bricks.length);
      snap.getContext('2d').drawImage(wall, 0, 0);
      loader.style.background = 'transparent';
      const tw = bw * 0.75, th = bh * 1.1, tiles = [];
      const rows = Math.ceil(LH / th) + 1;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * tw / 2;
        for (let x = -off; x < LW; x += tw) tiles.push({ x, y: r * th, d: (rows - r) * 0.022 + Math.random() * 0.14, rot: (Math.random() - 0.5) * 0.5 });
      }
      const s0 = performance.now();
      function drop(t) {
        const s = (t - s0) / 1000; let alive = false;
        lg.clearRect(0, 0, LW, LH);
        for (const p of tiles) {
          const k = s - p.d;
          if (k < 0) { lg.drawImage(snap, p.x, p.y, tw, th, p.x, p.y, tw, th); alive = true; continue; }
          if (k > 0.55) continue;
          alive = true;
          const dy = 2600 * k * k * LD, a = 1 - k / 0.55;
          lg.save(); lg.globalAlpha = a; lg.translate(p.x + tw / 2, p.y + th / 2 + dy); lg.rotate(p.rot * k * 2);
          lg.drawImage(snap, p.x, p.y, tw, th, -tw / 2, -th / 2, tw, th); lg.restore();
        }
        if (alive) requestAnimationFrame(drop); else { loader.classList.add('is-gone'); loader.removeAttribute('role'); }
      }
      requestAnimationFrame(drop);
    }, 330);
  }

  /* ================= live sky ================= */
  try { if (window.PlaasSky) { sky = window.PlaasSky($('#sky')); H.dataset.sky = 'on'; } } catch (e) { sky = null; }

  /* ================= day / night: the festoon lights ================= */
  const lightsBtn = $('#lights'), pill = $('.lights-pill', lightsBtn), festoon = $('#festoon');
  let bulbs = [], nightMix = isNight() ? 1 : 0;
  function placePill() {
    const w = $(`.lights-word[data-w="${isNight() ? 'night' : 'day'}"]`, lightsBtn);
    pill.style.width = w.offsetWidth + 'px';
    pill.style.transform = `translateX(${w.offsetLeft - 3}px)`;
    lightsBtn.setAttribute('aria-pressed', String(isNight()));
  }
  function buildFestoon() {
    const W = festoon.clientWidth || innerWidth;
    const span = PHONE.matches ? W / 2.2 : W / 4.6, sag = PHONE.matches ? 9 : 12, step = PHONE.matches ? 34 : 44;
    let d = '', html = '';
    bulbs = [];
    for (let x0 = -span * 0.3; x0 < W; x0 += span) {
      const x1 = x0 + span, cx = (x0 + x1) / 2;
      d += `M${x0.toFixed(1)} 1 Q${cx.toFixed(1)} ${(1 + sag * 2).toFixed(1)} ${x1.toFixed(1)} 1 `;
      for (let x = x0 + step / 2; x < x1 - 4; x += step) {
        if (x < 6 || x > W - 6) continue;
        const t = (x - x0) / span, y = 1 + 4 * t * (1 - t) * sag;
        bulbs.push({ x, y });
      }
    }
    bulbs.forEach(b => {
      html += `<g class="bulb" transform="translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})"><circle class="bulb-glow" r="8" cy="7" fill="url(#bglow)"/><rect class="bulb-cap" x="-1.6" y="0" width="3.2" height="3" rx=".6"/><ellipse class="bulb-glass" cx="0" cy="6.4" rx="3" ry="3.8"/></g>`;
    });
    festoon.setAttribute('viewBox', `0 0 ${W} 26`);
    festoon.innerHTML = `<defs><radialGradient id="bglow"><stop offset="0" stop-color="#FFD58A" stop-opacity=".95"/><stop offset="1" stop-color="#FFB85C" stop-opacity="0"/></radialGradient></defs><path class="wire" d="${d}"/>` + html;
    const gs = $$('.bulb', festoon);
    gs.forEach(g => g.classList.toggle('on', isNight()));
    bulbs.forEach((b, i) => b.el = gs[i]);
  }
  function setTheme(night, wave) {
    H.dataset.theme = night ? 'night' : 'day';
    $('meta[name="theme-color"]').content = night ? '#0F1E1D' : '#F6F1E6';
    placePill();
    if (hall) hall.setNight(night, !wave);
    const r = lightsBtn.getBoundingClientRect(), ox = r.left + r.width / 2;
    if (wave) { H.dataset.wave = ''; clearTimeout(setTheme.t); setTheme.t = setTimeout(() => H.removeAttribute('data-wave'), 2600); }
    bulbs.forEach(b => {
      const dly = wave ? Math.abs(b.x - ox) * (night ? 1.6 : 0.9) + Math.random() * 40 : 0;
      clearTimeout(b.to);
      if (dly) b.to = setTimeout(() => b.el.classList.toggle('on', night), dly); else b.el.classList.toggle('on', night);
    });
  }
  lightsBtn.addEventListener('click', () => {
    const night = !isNight();
    try { localStorage.setItem('plaasdam-theme', night ? 'night' : 'day'); } catch (e) {}
    setTheme(night, true);
  });
  buildFestoon(); placePill();
  if (D.fonts) D.fonts.ready.then(placePill);
  hallJob.then(() => { if (hall) hall.setNight(isNight(), true); });

  /* ================= windpomp wheel in the header ================= */
  const wheel = $('#pompWheel');
  (function () {
    let s = '';
    for (let i = 0; i < 16; i++) s += `<path d="M32 20.6 L33.1 4.5 L36.4 5.2 L33.4 20.8 Z" fill="currentColor" opacity="${i % 2 ? .62 : .9}" transform="rotate(${i * 22.5} 32 22)"/>`;
    wheel.innerHTML = s + '<circle cx="32" cy="22" r="16.5" fill="none" stroke="currentColor" stroke-width=".9" opacity=".6"/><circle cx="32" cy="22" r="9" fill="none" stroke="currentColor" stroke-width=".7" opacity=".5"/>';
  })();
  let pompA = 0, pompW = 0;

  /* ================= hanging tin letters (the TOTSIENS sign in the footer) ================= */
  const tinEls = $$('.tin-foot i');
  // r0: each letter rests a touch crooked on its nail, like the hand-cut letters on their real sign
  const tins = tinEls.map((el, i) => ({ el, th: 0, w: 0, y: -1, k: 0.85 + Math.random() * 0.3, delay: i * 0.085, started: false, cx: 0, r0: (Math.random() - 0.5) * 0.07 }));
  let tinOn = false;
  function startTin() { tinOn = true; tins.forEach(p => { p.started = false; p.t = 0; }); }
  tinEls.forEach(el => { el.style.opacity = 0; });
  function measureTin() { tins.forEach(p => { const r = p.el.getBoundingClientRect(); p.cx = r.left + r.width / 2; }); }
  tinEls.forEach((el, i) => el.addEventListener('pointerdown', () => { tins[i].w += (Math.random() < 0.5 ? -1 : 1) * 3.2; }));
  let lastPX = null;
  const footEl = $('.foot');
  footEl.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (lastPX !== null) {
      const vx = e.clientX - lastPX;
      tins.forEach(p => { const d = Math.abs(e.clientX - p.cx); if (d < 220) p.w += -vx * 0.006 * (1 - d / 220) * p.k; });
    }
    lastPX = e.clientX;
  });
  footEl.addEventListener('pointerleave', () => { lastPX = null; });
  function stepTin(dt, scrollV) {
    if (!tinOn) return false;
    let busy = false;
    const W0 = 9.5, Z = 0.12;
    for (const p of tins) {
      if (!p.started) {
        p.t += dt;
        if (p.t >= p.delay) { p.started = true; p.y = 0; p.fall = 0; p.th = (Math.random() < 0.5 ? -1 : 1) * (0.16 + Math.random() * 0.1); p.w = 0; }
        else { busy = true; continue; }
      }
      if (p.fall < 1) { p.fall = Math.min(1, p.fall + dt / 0.28); busy = true; }
      // damped pendulum, with a push from scroll speed (phones) or the pointer (desktop)
      const acc = -W0 * W0 * Math.sin(p.th) - 2 * Z * W0 * p.w + scrollV * 0.0009 * p.k;
      p.w += acc * dt; p.th += p.w * dt;
      if (Math.abs(p.th) > 0.0015 || Math.abs(p.w) > 0.004) busy = true; else { p.th = 0; p.w = 0; }
      const e = 1 - Math.pow(1 - p.fall, 3);
      p.el.style.opacity = Math.min(1, p.fall * 2.5);
      p.el.style.transform = `translate3d(0,${((1 - e) * -70).toFixed(1)}px,0) rotate(${(p.th + p.r0).toFixed(4)}rad)`;
    }
    return busy;
  }

  /* ================= brick-bond photo reveals ================= */
  const bonds = $$('.bond').map(fig => ({ fig, img: $('img', fig), tiles: null, built: 0, p: -1, iw: +fig.dataset.w, ih: +fig.dataset.h, src: '' }));
  bonds.forEach(b => b.fig.classList.add('js'));
  // the offline demo inlines photos as data: URIs; tiles share one blob URL instead of copying the string per tile
  const blobs = new Map();
  function tileUrl(s) {
    if (!s.startsWith('data:')) return s;
    if (!blobs.has(s)) {
      const [head, b64] = s.split(','), bin = atob(b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      blobs.set(s, URL.createObjectURL(new Blob([u8], { type: head.slice(5).split(';')[0] })));
    }
    return blobs.get(s);
  }
  function buildBond(b) {
    const W = b.fig.clientWidth, Hh = b.fig.clientHeight;
    if (!W || !Hh) return;
    b.src = tileUrl(b.img.currentSrc || b.img.src);
    const rows = Math.max(5, Math.round(Hh / clamp(W * 0.13, 34, 70)));
    const th = Hh / rows, tw = th * 2.7, gap = 2;
    const sc = Math.max(W / b.iw, Hh / b.ih), bwid = b.iw * sc, bhei = b.ih * sc, ox = (W - bwid) / 2, oy = (Hh - bhei) / 2;
    let box = $('.tiles', b.fig);
    if (!box) { box = D.createElement('div'); box.className = 'tiles'; box.setAttribute('aria-hidden', 'true'); b.fig.appendChild(box); }
    box.innerHTML = '';
    const list = [];
    for (let r = rows - 1, order = 0; r >= 0; r--) {
      const off = ((rows - 1 - r) % 2) * tw / 2;
      for (let x = -off; x < W; x += tw, order++) {
        const x0 = Math.max(0, x), x1 = Math.min(W, x + tw);
        const el = D.createElement('i'); el.className = 'tile';
        const y = r * th;
        el.style.cssText = `left:${x0 + gap / 2}px;top:${y + gap / 2}px;width:${x1 - x0 - gap}px;height:${th - gap}px;background-image:url("${b.src}");background-size:${bwid}px ${bhei}px;background-position:${ox - x0 - gap / 2}px ${oy - y - gap / 2}px`;
        box.appendChild(el); list.push(el);
      }
    }
    b.tiles = list.map((el, i) => ({ el, th: (i / list.length) * 0.78, last: -1 }));
    b.built = W; b.fresh = true; // keep progress, repaint every tile at it
  }
  // One way only: a wall once laid stays laid. The old two-way swap flipped a finished photo back to loose bricks
  // whenever progress wobbled around 100% (slow scrolling, the phone address bar changing innerHeight): that was the glitch.
  function stepBond(b, rect, vh) {
    if (b.done || rect.bottom < -50 || rect.top > vh + 50) return;
    if (!b.tiles || Math.abs(b.built - b.fig.clientWidth) > 1) buildBond(b);
    if (!b.tiles) return;
    // starts as the photo's bottom edge comes on screen, done when its top edge is high up: the courses rise bottom to top in view
    const p = Math.max(b.p, clamp((vh * 0.98 - rect.bottom) / Math.max(vh * 0.8 - rect.height, vh * 0.25), 0, 1));
    if (!b.fresh && p - b.p < 0.002 && p < 1) return;
    b.p = p; b.fresh = false;
    if (p >= 1) b.done = true;
    for (const t of b.tiles) {
      const k = clamp((p - t.th) / 0.22, 0, 1);
      if (k === t.last) continue; t.last = k;
      const e = 1 - Math.pow(1 - k, 3);
      t.el.style.opacity = e.toFixed(3);
      t.el.style.transform = k >= 1 ? 'none' : `translate3d(0,${((1 - e) * -22).toFixed(1)}px,0) scale(${(0.97 + 0.03 * e).toFixed(3)})`;
    }
    if (b.done) b.fig.classList.add('laid'); // the photo fades in over the finished wall, closing the joints
  }

  /* ================= photos pegged on the wire ================= */
  const track = $('#lineTrack'), wireSvg = $('#wire'), printsLi = $$('#prints li');
  const swings = printsLi.map(el => ({ el, th: 0, w: 0, k: 0.8 + Math.random() * 0.4 }));
  function drawWire() {
    const ul = $('#prints');
    const W = ul.scrollWidth, top = 22;
    const pegs = printsLi.map(li => li.offsetLeft + li.offsetWidth / 2);
    let d = `M0 ${top - 8} Q${(pegs[0] / 2).toFixed(1)} ${top + 10} ${pegs[0].toFixed(1)} ${top}`;
    for (let i = 1; i < pegs.length; i++) { const m = (pegs[i - 1] + pegs[i]) / 2; d += ` Q${m.toFixed(1)} ${top + 30} ${pegs[i].toFixed(1)} ${top}`; }
    d += ` Q${((pegs[pegs.length - 1] + W) / 2).toFixed(1)} ${top + 10} ${W} ${top - 8}`;
    wireSvg.setAttribute('width', W); wireSvg.setAttribute('height', 70);
    wireSvg.style.width = W + 'px';
    wireSvg.innerHTML = `<path d="${d}"/>`;
  }
  let trackX = track.scrollLeft, trackV = 0;
  track.addEventListener('scroll', () => { const x = track.scrollLeft; trackV += x - trackX; trackX = x; }, { passive: true });
  function stepSwing(dt, scrollV) {
    let busy = false;
    const W0 = 5.2, Z = 0.1, push = trackV / Math.max(dt, 0.008);
    trackV = 0;
    for (const s of swings) {
      const acc = -W0 * W0 * s.th - 2 * Z * W0 * s.w - push * 0.0011 * s.k + scrollV * 0.0004 * s.k;
      s.w += acc * dt; s.th += s.w * dt;
      s.th = clamp(s.th, -0.2, 0.2);
      if (Math.abs(s.th) > 0.0008 || Math.abs(s.w) > 0.003) busy = true; else { s.th = 0; s.w = 0; }
      s.el.style.transform = s.th ? `rotate(${s.th.toFixed(4)}rad)` : '';
    }
    return busy;
  }
  $$('.line-arrow').forEach(btn => btn.addEventListener('click', () => {
    const step = (printsLi[0].offsetWidth + 26) * (PHONE.matches ? 1 : 2);
    track.scrollBy({ left: btn.classList.contains('next') ? step : -step, behavior: 'smooth' });
  }));
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * (printsLi[0].offsetWidth + 26), behavior: 'smooth' }); }
  });

  /* viewer: native dialog (focus trap, Escape), Back closes it, focus returns to the print */
  const viewer = $('#viewer'), vImg = $('#viewerImg'), vCap = $('#viewerCap');
  let opener = null, dragX = 0, dragged = false;
  track.addEventListener('pointerdown', e => { dragX = e.clientX; dragged = false; });
  track.addEventListener('pointermove', e => { if (Math.abs(e.clientX - dragX) > 8) dragged = true; });
  $$('.print').forEach(b => b.addEventListener('click', e => {
    if (dragged) { e.preventDefault(); return; } // a drag is not a tap
    opener = b; const img = $('img', b);
    vImg.src = img.currentSrc || img.src; vImg.alt = img.alt; vCap.textContent = $('span', b).textContent;
    viewer.showModal(); history.pushState({ v: 1 }, '');
  }));
  const closeViewer = () => { if (viewer.open) viewer.close(); };
  $('#viewerX').addEventListener('click', () => history.back());
  viewer.addEventListener('click', e => { if (e.target === viewer) history.back(); });
  viewer.addEventListener('cancel', e => { e.preventDefault(); history.back(); });
  viewer.addEventListener('close', () => { if (opener) opener.focus({ preventScroll: true }); });
  addEventListener('popstate', closeViewer);

  /* ================= nav: glide, scroll-spy, phone menu ================= */
  const header = $('#top');
  let glide = null;
  function glideTo(el) {
    const y0 = scrollY, y1 = Math.max(0, el.getBoundingClientRect().top + scrollY - header.offsetHeight - 10);
    const dur = clamp(Math.abs(y1 - y0) / 3, 650, 950), s0 = performance.now();
    if (glide) cancelAnimationFrame(glide.raf);
    glide = { raf: 0 };
    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const run = t => {
      const k = clamp((t - s0) / dur, 0, 1);
      window.scrollTo({ top: y0 + (y1 - y0) * ease(k), behavior: 'instant' });
      if (k < 1 && glide) glide.raf = requestAnimationFrame(run);
      else { glide = null; el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
    };
    glide.raf = requestAnimationFrame(run);
  }
  ['wheel', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, () => { if (glide) { cancelAnimationFrame(glide.raf); glide = null; } }, { passive: true }));
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1); const el = id && D.getElementById(id);
    if (!el) return;
    e.preventDefault();
    if (H.hasAttribute('data-navopen')) setMenu(false, false);
    glideTo(el);
    history.replaceState(null, '', '#' + id);
  }));
  const spyIds = ['spaces', 'hall', 'photos', 'visit'], spyEls = spyIds.map(id => D.getElementById(id));
  const navLinks = $$('#nav a');

  const burger = $('#burger'), sheet = $('#sheet');
  function setMenu(open, focus = true) {
    if (open) H.dataset.navopen = ''; else H.removeAttribute('data-navopen');
    burger.setAttribute('aria-expanded', String(open));
    sheet.setAttribute('aria-hidden', String(!open));
    if (open) { sheet.removeAttribute('inert'); if (focus) setTimeout(() => $('a', sheet).focus({ preventScroll: true }), 80); }
    else { sheet.setAttribute('inert', ''); if (focus) burger.focus({ preventScroll: true }); }
  }
  burger.addEventListener('click', () => setMenu(!H.hasAttribute('data-navopen')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && H.hasAttribute('data-navopen')) setMenu(false); });
  D.addEventListener('pointerdown', e => { if (H.hasAttribute('data-navopen') && !sheet.contains(e.target) && !burger.contains(e.target)) setMenu(false, false); });

  /* ================= planner ================= */
  const range = $('#guests'), out = $('#guestsOut'), sum = $('#planSum'), month = $('#month'), form = $('#planForm'), tCount = $('#tableCount');
  (function months() {
    const now = new Date(); const fmt = new Intl.DateTimeFormat('en-ZA', { month: 'long', year: 'numeric' });
    let html = '<option value="">Not sure yet</option>';
    for (let i = 1; i <= 18; i++) { const d = new Date(now.getFullYear(), now.getMonth() + i, 1); const s = fmt.format(d); html += `<option>${s}</option>`; }
    month.innerHTML = html;
  })();
  function plan() {
    const n = +range.value, tables = Math.ceil(n / 10);
    out.textContent = n;
    range.style.setProperty('--fill', ((n - 20) / 180 * 100) + '%');
    tCount.textContent = tables;
    const kind = form.kind.value, chapel = form.chapel.value === 'yes';
    sum.textContent = `${n} guests at ${tables} long table${tables > 1 ? 's' : ''} of 10. ${kind === 'a wedding' ? 'Wedding' : 'Function'}${chapel ? ' with the ceremony in the chapel' : ''}${month.value ? ', ' + month.value : ''}.`;
    if (hall) hall.setGuests(n);
  }
  range.addEventListener('input', plan); form.addEventListener('change', plan);
  hallJob.then(plan);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const n = +range.value, kind = form.kind.value, chapel = form.chapel.value === 'yes';
    const msg = `Hi Die Plaasdam, we're planning ${kind} for about ${n} guests${month.value ? ' in ' + month.value : ''}` +
      `${kind === 'a wedding' ? (chapel ? ', with the ceremony in your chapel' : ', without the chapel') : ''}. Is the date open, and could you send your packages? (Sent from your website.)`;
    window.open('https://wa.me/27823252268?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });
  plan();

  /* ================= map: only after a tap ================= */
  $('#mapLoad').addEventListener('click', () => {
    const f = D.createElement('iframe');
    f.title = 'Map: Die Plaasdam, Sonland Park, Vereeniging';
    f.src = 'https://www.google.com/maps?q=Die+Plaasdam,+84+Helena+Van+Zyl+St,+Sonland+Park,+Vereeniging&z=15&output=embed';
    f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    $('#map').replaceChildren(f);
  });

  /* ================= the one frame loop: read everything, then write ================= */
  const progress = $('#progress');
  let lastY = scrollY, lastT = performance.now(), scrollV = 0, needRead = true;
  addEventListener('scroll', () => { needRead = true; }, { passive: true });
  let resizeT = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { buildFestoon(); placePill(); drawWire(); measureTin(); needRead = true; /* walls rebuild themselves only when their width changes (stepBond) */ }, 150);
  });
  if (D.fonts) D.fonts.ready.then(() => { drawWire(); measureTin(); needRead = true; });
  drawWire(); measureTin();

  let skyAcc = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
    // ---- read ----
    const y = scrollY, vh = innerHeight;
    const dy = y - lastY; lastY = y;
    const v = dy / Math.max(dt, 0.008);
    scrollV += (v - scrollV) * Math.min(1, dt * 12);
    let rects = null, spy = -1, maxS = 1;
    if (needRead) {
      rects = bonds.map(b => b.fig.getBoundingClientRect());
      for (let i = 0; i < spyEls.length; i++) if (spyEls[i].getBoundingClientRect().top < vh * 0.42) spy = i;
      maxS = Math.max(1, D.documentElement.scrollHeight - vh);
      if (!tinOn && tinEls.length && !H.hasAttribute('data-loading') && tinEls[0].getBoundingClientRect().top < vh * 0.88) startTin(); // the sign is hung as you reach it
    }
    // ---- write ----
    if (rects) {
      progress.style.transform = `scaleX(${clamp(y / maxS, 0, 1).toFixed(4)})`;
      bonds.forEach((b, i) => stepBond(b, rects[i], vh));
      navLinks.forEach((a, i) => { if (i === spy) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (y > vh * 0.6) H.dataset.dock = ''; else H.removeAttribute('data-dock');
      if (y > vh * 0.75) H.dataset.read = ''; else H.removeAttribute('data-read');
      needRead = false;
    }
    pompW = Math.min(14, pompW + Math.abs(dy) * 0.0016);
    pompW *= Math.exp(-dt * 1.2);
    if (pompW > 0.002) { pompA = (pompA + pompW * dt * 60) % 360; wheel.setAttribute('transform', `rotate(${pompA.toFixed(2)} 32 22)`); }
    stepTin(dt, PHONE.matches ? scrollV : scrollV * 0.3);
    stepSwing(dt, scrollV);
    // sky at ~30 fps (clouds drift slowly), paused when the tab is hidden
    nightMix += ((isNight() ? 1 : 0) - nightMix) * Math.min(1, dt * 3.2);
    skyAcc += dt;
    if (sky && !D.hidden && !H.hasAttribute('data-loading') && skyAcc >= (tier === 'low' ? 0.05 : 0.033)) { sky.draw(t / 1000, nightMix, y); skyAcc = 0; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
