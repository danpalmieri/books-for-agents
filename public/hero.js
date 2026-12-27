// The shelf: every volume in the library, one of them pulled out into the light.
window.startShelf = function (books, start, onFocus) {
  const stage = document.getElementById('stage'), canvas = document.getElementById('shelf');
  if (!window.THREE) return null;
  let R;
  try { R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60);

  // A dark room with a few long lamps, so that the foil has something to reflect.
  const room = new THREE.Scene();
  room.background = new THREE.Color('#2a0c10');
  const lamp = (w, h, x, y, z, i, c = '#fff1e0') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  lamp(2, 9, -7, 3, 5, 9); lamp(1, 8, 6, 2, 6, 7); lamp(9, 2, 0, 8, 2, 6); lamp(5, 1, 2, -1, 8, 2, '#ffb9a8');
  const pm = new THREE.PMREMGenerator(R);
  scene.environment = pm.fromScene(room, 0.03).texture;

  const key = new THREE.SpotLight('#ffe9d2', 260, 0, 0.62, 0.8);
  key.position.set(-4.5, 8, 8.5); key.target.position.set(0.8, 1, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  scene.add(key, key.target);

  const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const mat = (color, orm) => new THREE.MeshStandardMaterial({ map: color, roughnessMap: orm, metalnessMap: orm, metalness: 1, roughness: 1, envMapIntensity: 0.85 });
  const D = 1.42, GAP = 0.014;

  const group = new THREE.Group(), mirror = new THREE.Group();
  scene.add(group, mirror);
  let total = 0;
  const vols = books.map((b, i) => {
    const r = rng(b.s + 'size'), t = 0.2 + 0.27 * Math.min(1, b.n / 27000), h = 1.95 + r() * 0.36;
    const geo = new THREE.BoxGeometry(t, h, D, 8, 1, 1), p = geo.attributes.position, n = geo.attributes.normal, bulge = t * 0.13;
    for (let k = 0; k < p.count; k++) if (p.getZ(k) > 0) {
      const u = (2 * p.getX(k)) / t;
      p.setZ(k, p.getZ(k) + bulge * (1 - u * u));
      if (n.getZ(k) > 0.5) { const nx = (4 * bulge * u) / t, l = Math.hypot(nx, 1); n.setXYZ(k, nx / l, 0, 1 / l); }
    }
    geo.translate(0, h / 2, 0);
    const sw = 128, sh = Math.round((sw * h) / t / 2) * 2;
    const H = Math.min(1024, sh), W = Math.round((H * t) / h);
    const spine = mat(tex(paint(cv(W, H), b, 'color', 'spine'), true), tex(paint(cv(W, H), b, 'mask', 'spine')));
    const plain = new THREE.MeshStandardMaterial({ color: CLOTH[b.c].c, roughness: 0.92, envMapIntensity: 0.7 });
    const pc = cv(32, 128), g = pc.getContext('2d');
    g.fillStyle = CLOTH[b.c].c; g.fillRect(0, 0, 32, 128); g.fillStyle = '#ddd2bd'; g.fillRect(4, 0, 24, 121);
    g.fillStyle = 'rgba(90,60,40,.28)'; for (let x = 5; x < 28; x += 3) g.fillRect(x, 0, 1, 121);
    const pages = new THREE.MeshStandardMaterial({ map: tex(pc, true), roughness: 0.95, envMapIntensity: 0.6 });
    const mats = [plain, plain, pages, pages, spine, pages];
    const m = new THREE.Mesh(geo, mats); m.castShadow = m.receiveShadow = true; m.userData.i = i;
    const q = new THREE.Mesh(geo, mats); q.scale.y = -1;
    group.add(m); mirror.add(q);
    const o = { b, i, t, h, m, q, mats, x: total + t / 2, out: 0 };
    total += t + GAP;
    return o;
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ color: '#3a0911', transparent: true, opacity: 0.86, toneMapped: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 4; scene.add(floor);

  const dress = (o) => {
    if (o.dressed) return;
    o.dressed = true;
    const w = 640, h = Math.round((w * o.h) / D);
    o.mats[0] = mat(tex(paint(cv(w, h), o.b, 'color'), true), tex(paint(cv(w, h), o.b, 'mask')));
  };

  // Critically damped spring: starts and stops gently, and can be redirected mid-way.
  const at = (x) => ({ x, v: 0 });
  const spring = (s, to, w, dt) => {
    const d = s.x - to, k = (s.v + w * d) * dt, e = Math.exp(-w * dt);
    s.v = (s.v - w * k) * e; s.x = to + (d + k) * e;
  };
  for (const o of vols) Object.assign(o, { out: at(0), turn: at(0), gap: at(0) });

  const HOLD = 14; // seconds a book rests before the shelf moves on by itself
  const row = at(0), sx = at(0), sy = at(0);
  let focus = start, want = 0, px = 0, py = 0, seen = true, narrow = false, raf = 0, last = 0, idle = 0, over = false, auto = true, touched = false, drag = null;
  const wrap = (v) => v - total * Math.round(v / total);
  // Covers are painted while the shelf rests, so that no frame is lost when a book comes out.
  const ahead = (i) => {
    const o = vols[(i + books.length) % books.length];
    if (o.dressed) return;
    dress(o);
    R.initTexture(o.mats[0].map); R.initTexture(o.mats[0].roughnessMap);
  };
  const later = window.requestIdleCallback ?? ((f) => setTimeout(f, 200));
  const setFocus = (i, self) => {
    focus = (i + books.length) % books.length; idle = 0; auto = !!self;
    ahead(focus); want = row.x + wrap(vols[focus].x - row.x);
    onFocus(books[focus]);
    kick();
  };
  // Once a visitor picks a book, the shelf stops moving on by itself.
  const choose = (i) => { touched = true; setFocus(i); };

  function size() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    narrow = w < 860;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, narrow ? 2 : 1.75)); R.setSize(w, h, false);
    cam.aspect = w / h;
    // The row stands low in the frame, right of centre on wide screens.
    cam.position.set(0, 1.75, narrow ? 13.6 : 13.3 * Math.max(1, 880 / h));
    cam.setViewOffset(w, h, narrow ? 0 : -w * 0.23, narrow ? -h * 0.17 : -h * 0.215, w, h);
    cam.updateProjectionMatrix(); kick();
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.04, Math.max(0, (now - last) / 1000)); last = now;
    const calm = still.matches, held = drag && drag.moved > 6, chosen = vols[focus];
    if (!calm && !touched && !drag && !over && (idle += dt) > HOLD) setFocus(focus + 1, true);
    if (calm) {
      row.x = want;
      for (const o of vols) o.out.x = o.turn.x = o.gap.x = o === chosen ? 1 : 0;
    } else {
      spring(row, want, held ? 16 : auto ? 2 : 3.6, dt);
      spring(sx, px, 2.4, dt); spring(sy, py, 2.4, dt);
      // One book at a time: it closes, slides home, and only then does the next one slide out and open.
      const pace = auto ? 1 : 1.8;
      let open = 0, away = 0;
      for (const o of vols) if (o !== vols[focus] || held) { open = Math.max(open, o.turn.x); away = Math.max(away, o.out.x); }
      const near = Math.abs(want - row.x) < 0.9;
      for (const o of vols) {
        const on = o === vols[focus] && !held;
        if (!on && o.out.x + o.turn.x + o.gap.x < 1e-4) { o.out.x = o.turn.x = o.gap.x = o.out.v = o.turn.v = o.gap.v = 0; continue; }
        spring(o.gap, on || o.out.x > 0.12 ? 1 : 0, 2.6 * pace, dt);
        spring(o.out, on ? (near && open < 0.12 ? 1 : Math.min(o.out.x, 1)) : o.turn.x > 0.16 ? Math.min(o.out.x, 1) : 0, 2.7 * pace, dt);
        spring(o.turn, on && o.out.x > 0.74 && away < 0.5 ? 1 : 0, 2.5 * pace, dt);
      }
      if (vols[focus].turn.x > 0.98 && !drag) later(() => { ahead(focus + 1); });
    }
    // Neighbours give a sliding book a little room, and an open one more.
    const parted = vols.filter((o) => o.gap.x > 0);
    for (const o of vols) {
      const d = wrap(o.x - row.x);
      let part = 0;
      for (const g of parted) if (g !== o) { const a = wrap(o.x - g.x); part += (g.gap.x * 0.06 + g.turn.x * 0.28) * Math.tanh(a * 14) * Math.exp(-Math.abs(a) * 0.5); }
      const turn = o.turn.x * (1.02 + sx.x * 0.22 + (calm ? 0 : Math.sin(now / 5200) * 0.03));
      for (const m of [o.m, o.q]) {
        m.position.x = d + part + o.turn.x * 0.15; m.position.z = o.out.x * 2.5;
        m.rotation.y = -turn;
        m.visible = Math.abs(d) < 11;
      }
    }
    cam.position.x = sx.x * 0.28; cam.position.y = 1.75 - sy.x * 0.14;
    cam.lookAt(0, 1.12, 0);
    R.render(scene, cam);
    stage.classList.add('on');
    // setFocus() above may have asked for the next frame already; a second loop would double the speed.
    if (!calm && !document.hidden) kick();
  }
  function kick() { if (!raf && seen) raf = requestAnimationFrame(frame); }

  // Hovering or focusing the shelf holds the current book.
  const hero = stage.parentElement;
  for (const [n, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) hero.addEventListener(n, (e) => { if (e.pointerType !== 'touch') { over = v; idle = 0; } });
  const ray = new THREE.Raycaster(), v = new THREE.Vector2();
  stage.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, want: row.x, moved: 0, at: e.timeStamp, last: e.clientX, v: 0 }; stage.setPointerCapture(e.pointerId); stage.classList.add('drag'); });
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    px = ((e.clientX - r.left) / r.width) * 2 - 1; py = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (drag) {
      // The spines stay under the finger.
      const unit = (2 * (cam.position.z - D / 2) * Math.tan((cam.fov * Math.PI) / 360)) / r.height;
      const dx = e.clientX - drag.x, t = Math.max(1, e.timeStamp - drag.at);
      drag.v += ((-(e.clientX - drag.last) * unit * 1000) / t - drag.v) * 0.35; drag.at = e.timeStamp; drag.last = e.clientX;
      drag.moved = Math.max(drag.moved, Math.abs(dx));
      if (drag.moved > 6) want = drag.want - dx * unit;
    }
    kick();
  });
  const end = (e) => {
    if (!drag) return;
    const d = drag; drag = null; stage.classList.remove('drag');
    if (e.type === 'pointercancel') return choose(focus);
    if (d.moved > 6) {
      if (e.timeStamp - d.at < 80) want += Math.max(-4, Math.min(4, d.v * 0.3));
      let best = 0, bd = 1e9;
      for (const o of vols) { const q = Math.abs(wrap(o.x - want)); if (q < bd) { bd = q; best = o.i; } }
      return choose(best);
    }
    const r = stage.getBoundingClientRect();
    v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, cam);
    const hit = ray.intersectObjects(group.children)[0];
    if (!hit) return;
    if (hit.object.userData.i === focus) location.href = books[focus].u; else choose(hit.object.userData.i);
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver((x) => { seen = x[0].isIntersecting; last = performance.now(); kick(); }).observe(stage);
  document.addEventListener('visibilitychange', kick);
  size(); setFocus(start, true); row.x = want - 1.8;
  return { next: () => choose(focus + 1), prev: () => choose(focus - 1) };
};
