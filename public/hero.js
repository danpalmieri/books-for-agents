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

  let focus = start, want = 0, row = 0, px = 0, py = 0, sx = 0, sy = 0, seen = true, narrow = false, raf = 0, last = 0, idle = 0, over = false;
  const wrap = (v) => v - total * Math.round(v / total);
  const setFocus = (i, quiet) => {
    focus = (i + books.length) % books.length; idle = 0;
    dress(vols[focus]); want = row + wrap(vols[focus].x - row);
    if (!quiet) onFocus(books[focus]);
    kick();
  };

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
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const e = still.matches ? 1 : 1 - Math.exp(-dt * 4.2);
    row += (want - row) * e; sx += (px - sx) * e; sy += (py - sy) * e;
    if (!still.matches && !drag && !over) { idle += dt; if (idle > 6) setFocus(focus + 1); }
    for (const o of vols) {
      o.out += ((o.i === focus ? 1 : 0) - o.out) * e;
      const k = o.out, d = wrap(o.x - row), part = o.i === focus ? 0 : Math.sign(d) * 0.34 * Math.exp(-Math.abs(d) * 0.5);
      const s = k * k * (3 - 2 * k);
      for (const m of [o.m, o.q]) {
        m.position.x = d + part + s * 0.15; m.position.z = s * 2.5;
        m.rotation.y = -s * (1.02 + sx * 0.3 + (still.matches ? 0 : Math.sin(now / 2600) * 0.07));
        m.visible = Math.abs(d) < 11;
      }
    }
    cam.position.x = sx * 0.35; cam.position.y = 1.75 - sy * 0.18;
    cam.lookAt(0, 1.12, 0);
    R.render(scene, cam);
    stage.classList.add('on');
    if (seen && !still.matches && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && seen) raf = requestAnimationFrame(frame); }

  let drag = null;
  // Hovering or focusing the shelf holds the current book.
  const hero = stage.parentElement;
  for (const [n, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) hero.addEventListener(n, (e) => { if (e.pointerType !== 'touch') { over = v; idle = 0; } });
  const ray = new THREE.Raycaster(), v = new THREE.Vector2();
  stage.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, want, moved: 0 }; stage.setPointerCapture(e.pointerId); stage.classList.add('drag'); });
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    px = ((e.clientX - r.left) / r.width) * 2 - 1; py = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (drag) { const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx)); if (drag.moved > 6) want = drag.want - dx * (narrow ? 0.012 : 0.0065); }
    kick();
  });
  const end = (e) => {
    if (!drag) return;
    const d = drag; drag = null; stage.classList.remove('drag');
    if (e.type === 'pointercancel') return setFocus(focus);
    if (d.moved > 6) {
      let best = 0, bd = 1e9;
      for (const o of vols) { const q = Math.abs(wrap(o.x - want)); if (q < bd) { bd = q; best = o.i; } }
      return setFocus(best);
    }
    const r = stage.getBoundingClientRect();
    v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, cam);
    const hit = ray.intersectObjects(group.children)[0];
    if (!hit) return;
    if (hit.object.userData.i === focus) location.href = `/books/${books[focus].s}`; else setFocus(hit.object.userData.i);
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver((x) => { seen = x[0].isIntersecting; last = performance.now(); kick(); }).observe(stage);
  document.addEventListener('visibilitychange', kick);
  size(); setFocus(start); row = want;
  return { next: () => setFocus(focus + 1), prev: () => setFocus(focus - 1) };
};
