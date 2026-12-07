/* "Set the hall": their face-brick reception hall in three.js (steel trusses, festoon lights,
   long wooden tables and black chairs as in their photo). The guest slider lays tables in and out.
   Renders only when something changes (or a slow idle drift on fast devices while on screen). */
(function () {
  'use strict';
  const BASE = document.currentScript && document.currentScript.src;

  async function create(canvas, stage) {
    const THREE = await import(window.PLAAS_THREE_URL || new URL('three.module.min.js', BASE).href);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    const maxTex = renderer.capabilities.maxTextureSize;
    const TEX = Math.min(1024, maxTex);

    const scene = new THREE.Scene();
    const L = 30, W = 16, WH = 4.6; // hall length (x), width (z), wall height: an illustration, not a survey
    const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 200);
    const target = new THREE.Vector3(-2.2, 0.2, 1.6);

    /* ---------- textures drawn in code ---------- */
    function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
    function brickTex() {
      const c = document.createElement('canvas'); c.width = TEX; c.height = TEX / 2;
      const g = c.getContext('2d'), R = rnd(7);
      const bw = TEX / 8, bh = bw * 0.31, m = Math.max(2, TEX / 340);
      g.fillStyle = '#b9ab95'; g.fillRect(0, 0, c.width, c.height);
      const pal = [[150, 84, 60], [164, 96, 68], [138, 76, 54], [172, 108, 78], [128, 70, 52], [156, 92, 72], [180, 120, 90]];
      for (let y = 0, row = 0; y < c.height; y += bh, row++) {
        for (let x = -(row % 2) * bw / 2; x < c.width; x += bw) {
          const p = pal[(R() * pal.length) | 0], k = 0.86 + R() * 0.24;
          g.fillStyle = `rgb(${p[0] * k | 0},${p[1] * k | 0},${p[2] * k | 0})`;
          g.fillRect(x + m / 2, y + m / 2, bw - m, bh - m);
          for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${R() < .5 ? '40,20,10' : '230,190,150'},${R() * 0.12})`; g.fillRect(x + R() * bw, y + R() * bh, 1 + R() * 3, 1 + R() * 2); }
        }
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      return t;
    }
    function floorTex() {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const g = c.getContext('2d'), R = rnd(3);
      g.fillStyle = '#8f908c'; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2600; i++) { const r = 2 + R() * 18; g.fillStyle = `rgba(${R() < .5 ? '60,60,58' : '200,200,195'},${R() * 0.05})`; g.beginPath(); g.arc(R() * 512, R() * 512, r, 0, 7); g.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3);
      return t;
    }
    function woodTex() {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const g = c.getContext('2d'), R = rnd(11);
      g.fillStyle = '#c79a66'; g.fillRect(0, 0, 512, 128);
      for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${R() < .6 ? '120,72,34' : '236,196,140'},${0.08 + R() * 0.12})`; g.lineWidth = 1 + R() * 2; const y = R() * 128; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + R() * 8 - 4, 340, y + R() * 8 - 4, 512, y + R() * 6 - 3); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }

    /* ---------- the room ---------- */
    const brick = brickTex();
    const wallMat = (rx, ry) => { const t = brick.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); };
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(L, W), new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.55, metalness: 0.0, color: 0xdedbd4 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(L + 0.6, 0.4, W + 0.6), new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 0.9 }));
    slab.position.y = -0.201; scene.add(slab);

    const back = new THREE.Mesh(new THREE.BoxGeometry(L, WH, 0.3), wallMat(L / 1.8, WH / 0.9));
    back.position.set(0, WH / 2, -W / 2 - 0.15); back.receiveShadow = true; scene.add(back);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.3, WH, W), wallMat(W / 1.8, WH / 0.9));
    right.position.set(L / 2 + 0.15, WH / 2, 0); right.receiveShadow = true; scene.add(right);
    const lowLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, W), wallMat(W / 1.8, 0.9 / 0.9));
    lowLeft.position.set(-L / 2 - 0.15, 0.45, 0); scene.add(lowLeft);
    // the bright doorway at the back, like the white double door in their photo
    const doorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3dc, emissiveIntensity: 0.85 });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.7), doorMat);
    door.position.set(3, 1.35, -W / 2 + 0.005); scene.add(door);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x3e4a45, roughness: 0.6 });
    [[-1.35, 1.4, 0.12, 2.8], [1.35, 1.4, 0.12, 2.8], [0, 2.76, 2.82, 0.12]].forEach(([x, y, w, h]) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), frameMat); f.position.set(3 + x, y, -W / 2 + 0.05); scene.add(f);
    });
    // green uplights on the back wall, as in their photo
    const upMat = new THREE.MeshBasicMaterial({ color: 0x7dd6a0, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
    const upGeo = new THREE.PlaneGeometry(1.6, 3.4);
    const ups = [-11, -5].map(x => { const m = new THREE.Mesh(upGeo, upMat); m.position.set(x, 1.8, -W / 2 + 0.02); scene.add(m); return m; });

    /* steel trusses: one instanced mesh for every member */
    const steel = new THREE.MeshStandardMaterial({ color: 0x3b3f42, roughness: 0.55, metalness: 0.6 });
    const members = [];
    const RIDGE = 6.4;
    const addBeam = (a, b, t) => members.push([a, b, t || 0.14]);
    for (let x = -L / 2 + 2.5; x <= L / 2 - 2.4; x += 5) {
      const l = new THREE.Vector3(x, WH, -W / 2), r = new THREE.Vector3(x, WH, W / 2), top = new THREE.Vector3(x, RIDGE, 0);
      addBeam(l, top, 0.18); addBeam(top, r, 0.18); addBeam(l, r, 0.12);
      for (let k = 1; k < 4; k++) {
        const z = -W / 2 + (W / 2) * (k / 4); const yy = WH + (RIDGE - WH) * (k / 4);
        addBeam(new THREE.Vector3(x, WH, z), new THREE.Vector3(x, yy, z), 0.07);
        addBeam(new THREE.Vector3(x, WH, -z), new THREE.Vector3(x, yy, -z), 0.07);
      }
      addBeam(new THREE.Vector3(x, WH, 0), top, 0.08);
    }
    for (const z of [-W / 2, -W / 4, 0, W / 4, W / 2]) {
      const y = WH + (RIDGE - WH) * (1 - Math.abs(z) / (W / 2));
      addBeam(new THREE.Vector3(-L / 2 + 2.5, y, z), new THREE.Vector3(L / 2 - 2.5, y, z), 0.09);
    }
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const trussMesh = new THREE.InstancedMesh(unit, steel, members.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    members.forEach(([a, b, t], i) => {
      const d = new THREE.Vector3().subVectors(b, a); const len = d.length();
      P.copy(a).addScaledVector(d, 0.5); Q.setFromUnitVectors(up, d.normalize()); S.set(t, len, t);
      trussMesh.setMatrixAt(i, M.compose(P, Q, S));
    });
    trussMesh.castShadow = false; scene.add(trussMesh);

    /* festoon strings: zig-zag between the trusses, sagging */
    const bulbPos = [];
    const wirePts = [];
    const spans = [];
    for (let x = -L / 2 + 2.5; x < L / 2 - 4.9; x += 5) spans.push(x);
    spans.forEach((x0, si) => {
      const zs = [-W / 2 + 1, -W / 4, 0, W / 4, W / 2 - 1];
      zs.forEach((z, zi) => {
        const a = new THREE.Vector3(x0, WH - 0.05, z), b = new THREE.Vector3(x0 + 5, WH - 0.05, zs[(zi + 1 + si) % zs.length] * 0.92);
        const seg = 14, pts = [];
        for (let k = 0; k <= seg; k++) {
          const t = k / seg; const p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= 4 * t * (1 - t) * 0.9; // parabolic sag
          pts.push(p);
          if (k) wirePts.push(pts[k - 1], p);
          if (k % 2 === 1) bulbPos.push(p.clone().add(new THREE.Vector3(0, -0.12, 0)));
        }
      });
    });
    const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePts);
    const wire = new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({ color: 0x2b2b2b, transparent: true, opacity: 0.55 }));
    scene.add(wire);
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffc46b, emissiveIntensity: 0.5, roughness: 0.3 });
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), bulbMat, bulbPos.length);
    bulbPos.forEach((p, i) => bulbs.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z)));
    scene.add(bulbs);
    // soft glow sprites around bulbs (night)
    const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(.25, 'rgba(255,190,100,.45)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const glowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const glows = new THREE.Group();
    bulbPos.forEach((p, i) => { if (i % 2) return; const s = new THREE.Sprite(glowMat); s.position.copy(p); s.scale.setScalar(0.9); glows.add(s); });
    scene.add(glows);

    /* ---------- lights ---------- */
    const hemi = new THREE.HemisphereLight(0xfff4e2, 0x5d5044, 1.25);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff0d8, 1.6);
    sun.position.set(-10, 18, 12); sun.target.position.set(0, 0, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 10, bottom: -10, near: 2, far: 50 });
    sun.shadow.bias = -0.0008; sun.shadow.radius = 4;
    scene.add(sun, sun.target);
    const warm = [[-8, 3.6, -2], [3, 3.6, 2], [11, 3.6, -1]].map(p => { const l = new THREE.PointLight(0xffb866, 0, 16, 1.6); l.position.set(...p); scene.add(l); return l; });

    /* ---------- tables and chairs (instanced) ---------- */
    const MAXT = 20, SEATS = 10;
    const TL = 3.0, TW = 0.95, TH = 0.76;
    const wood = new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.62 });
    const runnerMat = new THREE.MeshStandardMaterial({ color: 0x5f8f6e, roughness: 0.85 });
    const black = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.5, metalness: 0.1 });
    const tops = new THREE.InstancedMesh(new THREE.BoxGeometry(TL, 0.06, TW), wood, MAXT);
    const runners = new THREE.InstancedMesh(new THREE.BoxGeometry(TL * 0.96, 0.012, 0.36), runnerMat, MAXT);
    const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, TH, 0.08), wood, MAXT * 4);
    const seats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.05, 0.44), black, MAXT * SEATS);
    const backs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.48, 0.05), black, MAXT * SEATS);
    const cLegs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.45, 0.035), black, MAXT * SEATS * 4);
    [tops, runners, legs, seats, backs, cLegs].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); });
    // layout: four long rows joined end to end, the dance floor kept open at the front
    const slots = [];
    const rowsZ = [-5.4, -1.9, 1.9, 5.4];
    for (let s = 0; s < 5; s++) for (let r = 0; r < 4; r++) slots.push(new THREE.Vector3(-12 + s * (TL + 0.04), 0, rowsZ[r]));
    const anim = slots.map(() => ({ v: 0, to: 0, delay: 0 }));
    const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
    function place(i, e) {
      const s = slots[i];
      if (e <= 0.001) {
        tops.setMatrixAt(i, ZERO); runners.setMatrixAt(i, ZERO);
        for (let k = 0; k < 4; k++) legs.setMatrixAt(i * 4 + k, ZERO);
        for (let c = 0; c < SEATS; c++) { seats.setMatrixAt(i * SEATS + c, ZERO); backs.setMatrixAt(i * SEATS + c, ZERO); for (let k = 0; k < 4; k++) cLegs.setMatrixAt((i * SEATS + c) * 4 + k, ZERO); }
        return;
      }
      const lift = (1 - e) * 1.6, sc = 0.6 + 0.4 * e;
      Q.identity();
      tops.setMatrixAt(i, M.compose(P.set(s.x, TH + lift, s.z), Q, S.set(sc, 1, sc)));
      runners.setMatrixAt(i, M.compose(P.set(s.x, TH + 0.036 + lift, s.z), Q, S.set(sc, 1, sc)));
      const lx = TL / 2 - 0.12, lz = TW / 2 - 0.1;
      [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([dx, dz], k) => legs.setMatrixAt(i * 4 + k, M.compose(P.set(s.x + dx * sc, TH / 2 + lift, s.z + dz * sc), Q, S.set(1, 1, 1))));
      for (let c = 0; c < SEATS; c++) {
        const side = c < 5 ? -1 : 1, k5 = c % 5;
        const ce = Math.max(0, Math.min(1, e * 1.25 - k5 * 0.05));
        const cx = s.x - TL / 2 + 0.32 + k5 * ((TL - 0.64) / 4), cz = s.z + side * (TW / 2 + 0.32 - (1 - ce) * 0.25);
        const cl = (1 - ce) * 0.9, idx = i * SEATS + c, csc = Math.max(0.001, ce);
        seats.setMatrixAt(idx, M.compose(P.set(cx, 0.46 + cl, cz), Q, S.set(csc, 1, csc)));
        backs.setMatrixAt(idx, M.compose(P.set(cx, 0.72 + cl, cz + side * 0.2), Q, S.set(csc, csc, 1)));
        [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]].forEach(([dx, dz], k) => cLegs.setMatrixAt(idx * 4 + k, M.compose(P.set(cx + dx * csc, 0.225 + cl, cz + dz * csc), Q, S.set(1, csc, 1))));
      }
    }
    function flush() { [tops, runners, legs, seats, backs, cLegs].forEach(m => m.instanceMatrix.needsUpdate = true); }
    slots.forEach((_, i) => place(i, 0)); flush();

    /* ---------- camera, drag, render on demand ---------- */
    let yaw = 0, yawTo = 0, drift = 0, w = 0, h = 0, dirty = true, visible = false, tier = 'high', night = 0, nightTo = 0, lost = false;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    function aim() {
      const narrow = w / h < 1.1;
      const asp = w / h, dist = narrow ? 34 / Math.min(1, asp + 0.15) : 29.5, a = -0.38 + yaw + drift;
      camera.position.set(target.x + Math.sin(a) * dist, narrow ? 19 : 15, target.z + Math.cos(a) * dist);
      camera.fov = narrow ? 42 : 36; camera.updateProjectionMatrix();
      camera.lookAt(target);
    }
    function resize() {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (r.width === w && r.height === h) return;
      w = r.width; h = r.height;
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      camera.aspect = w / h; aim(); dirty = true;
    }
    new ResizeObserver(resize).observe(canvas);
    let down = null;
    canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, yaw: yawTo, id: e.pointerId, h: false }; });
    canvas.addEventListener('pointermove', e => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.h && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { down.h = true; canvas.setPointerCapture(e.pointerId); }
      if (down.h) { yawTo = Math.max(-0.75, Math.min(0.75, down.yaw - dx * 0.005)); wake(); }
    });
    const end = () => { down = null; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; stage.dataset['3d'] = 'off'; });
    canvas.addEventListener('webglcontextrestored', () => { lost = false; stage.dataset['3d'] = 'on'; dirty = true; wake(); });
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); }, { rootMargin: '10%' }).observe(canvas);

    function applyLight(n) {
      hemi.intensity = 1.25 - 1.0 * n;
      hemi.color.setHex(n > 0.5 ? 0xb8c4d0 : 0xfff4e2);
      sun.intensity = 1.6 * (1 - n) + 0.05;
      bulbMat.emissiveIntensity = 0.5 + 3.2 * n;
      glowMat.opacity = n * 0.85;
      upMat.opacity = 0.18 * n;
      warm.forEach(l => l.intensity = 26 * n);
      doorMat.emissiveIntensity = 0.85 - 0.55 * n;
      renderer.toneMappingExposure = 1.05 + 0.15 * n;
    }
    applyLight(0);

    let raf = 0, last = 0, guestsN = 0;
    function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    function loop(t) {
      raf = 0;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      let busy = false;
      // tables
      let moved = false;
      anim.forEach((a, i) => {
        if (a.delay > 0) { a.delay -= dt; busy = true; return; }
        if (a.v !== a.to) {
          const step = dt * 2.6;
          a.v = a.to > a.v ? Math.min(a.to, a.v + step) : Math.max(a.to, a.v - step);
          const e = a.to ? 1 - Math.pow(1 - a.v, 3) : a.v * a.v;
          place(i, e); moved = true; busy = true;
        }
      });
      if (moved) { flush(); dirty = true; }
      // camera
      if (Math.abs(yawTo - yaw) > 0.0005) { yaw += (yawTo - yaw) * Math.min(1, dt * 6); busy = true; dirty = true; }
      if (tier === 'high' && visible && !down) { drift = Math.sin(t / 7000) * 0.06; dirty = true; busy = true; }
      if (Math.abs(nightTo - night) > 0.002) { night += (nightTo - night) * Math.min(1, dt * 2.4); applyLight(night); busy = true; dirty = true; }
      if (dirty && visible && !lost) { aim(); renderer.render(scene, camera); dirty = false; }
      if (busy && visible) raf = requestAnimationFrame(loop);
    }

    function setGuests(n, instant) {
      const tables = Math.ceil(n / SEATS); guestsN = n;
      let rank = 0;
      anim.forEach((a, i) => {
        const to = i < tables ? 1 : 0;
        if (a.to !== to) { a.delay = instant ? 0 : rank++ * 0.07; a.to = to; if (instant) { a.v = to; place(i, to); } }
      });
      if (instant) flush();
      dirty = true; wake();
      return tables;
    }

    resize();
    aim();
    setGuests(120, true);
    await (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera)));
    renderer.render(scene, camera);
    stage.dataset['3d'] = 'on';

    return {
      setGuests,
      setNight(on, instant) { nightTo = on ? 1 : 0; if (instant) { night = nightTo; applyLight(night); dirty = true; } wake(); },
      setTier(t) { tier = t; if (t === 'low') { dpr = 1; renderer.shadowMap.enabled = false; sun.castShadow = false; } else if (t === 'mid') dpr = Math.min(dpr, 1.25); w = 0; resize(); dirty = true; wake(); }
    };
  }
  window.PlaasHall = { create };
})();
