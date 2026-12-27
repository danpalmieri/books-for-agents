// Mind map page: lays the nested list out as a map to drag, zoom and open.
{
  const stage = document.getElementById('mm'), cv = stage.querySelector('.mm-cv');
  const rootEl = stage.querySelector('.mm-root'), tools = document.getElementById('mm-tools');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg', INKS = 6;
  const MIN = 0.25, MAX = 2.5;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  cv.prepend(svg);

  const nodes = [];
  const read = (ul, parent, level) => [...ul.children].map((li, i) => {
    const n = { el: li.firstElementChild, ul: li.querySelector(':scope > ul'), parent, level, open: false };
    n.branch = parent ? parent.branch : n;
    n.ink = parent ? parent.ink : `var(--m${i % INKS})`;
    n.el.style.setProperty('--ink', n.ink);
    n.path = svg.appendChild(document.createElementNS(NS, 'path'));
    n.path.setAttribute('class', `l${level}`);
    n.path.style.stroke = n.ink;
    n.el.classList.add(`l${level}`);
    nodes.push(n);
    n.kids = n.ul ? read(n.ul, n, level + 1) : [];
    if (n.ul) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mm-t';
      b.append(...n.el.querySelector('.mm-t').childNodes);
      const c = document.createElement('i');
      c.setAttribute('aria-hidden', 'true');
      c.textContent = n.kids.length;
      b.append(c);
      n.el.querySelector('.mm-t').replaceWith(b);
      n.button = b;
      n.el.classList.add('has');
      n.el.addEventListener('click', () => toggle(n));
    }
    return n;
  });
  const branches = read(cv.querySelector(':scope > ul'), null, 1);
  const inner = nodes.filter((n) => n.ul);
  const shown = (n) => !n.parent || (n.parent.open && shown(n.parent));

  let narrow, rootW, rootH, view = { x: 0, y: 0, k: 1 }, frame = 0;

  function measure() {
    narrow = stage.clientWidth < 760;
    stage.classList.toggle('narrow', narrow);
    for (const n of inner) n.ul.hidden = false;
    rootW = rootEl.offsetWidth; rootH = rootEl.offsetHeight;
    for (const n of nodes) {
      n.w = n.el.offsetWidth; n.h = n.el.offsetHeight;
      // The branch line runs right under the label, with the note below it.
      n.a = n.el.querySelector('.mm-t').offsetHeight + (n.level === 1 ? 7 : 3);
    }
    // Split by total size and not by what is open, so branches never change side.
    const size = (n) => n.kids.reduce((s, k) => s + size(k), 1);
    const total = branches.reduce((s, n) => s + size(n), 0);
    let right = 0;
    for (const n of nodes) {
      if (n.parent) { n.side = n.branch.side; continue; }
      n.side = narrow || right + size(n) / 2 <= total / 2 ? 1 : -1;
      right += size(n);
    }
    for (const n of nodes) n.el.classList.toggle('left', n.side < 0);
  }

  // Set the target position (tx, ty) of every node. x is the edge closest to the book.
  function layout() {
    const GAP_X = narrow ? [30, 34, 30] : [84, 58, 46], GAP_Y = [30, 18, 12];
    for (const side of [1, -1]) {
      const top = branches.filter((n) => n.side === side);
      const widths = [0, 0, 0];
      for (const n of nodes) if (n.side === side && shown(n)) widths[n.level - 1] = Math.max(widths[n.level - 1], n.w);
      const xs = [];
      widths.reduce((x, w, i) => { xs[i] = x + GAP_X[i]; return xs[i] + w; }, rootW / 2);

      const shift = (n, d) => { n.ty += d; if (n.open) n.kids.forEach((k) => shift(k, d)); };
      const place = (n, y) => {
        n.tx = side * xs[n.level - 1];
        n.ty = y;
        if (!n.open) return y + n.h;
        const end = column(n.kids, y, GAP_Y[n.level]);
        const first = n.kids[0], last = n.kids[n.kids.length - 1];
        n.ty = (first.ty + first.a + last.ty + last.a) / 2 - n.a;
        if (n.ty < y) { const d = y - n.ty; n.ty = y; n.kids.forEach((k) => shift(k, d)); return Math.max(end + d, n.ty + n.h); }
        return Math.max(end, n.ty + n.h);
      };
      const column = (list, y, gap) => {
        for (const n of list) y = place(n, y) + gap;
        return y - gap;
      };
      const h = column(top, 0, GAP_Y[0]);
      top.forEach((n) => shift(n, -h / 2));
    }
    // What is closed folds into the end of the item that holds it.
    for (const n of nodes) {
      if (shown(n)) continue;
      let p = n.parent;
      while (!shown(p)) p = p.parent;
      n.tx = p.tx + p.side * p.w; n.ty = p.ty + p.a - n.a;
    }
  }

  function draw() {
    cv.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.k})`;
    for (const n of nodes) {
      const { x, y, o, side, w, a, parent: p } = n;
      n.el.style.transform = `translate(${side > 0 ? x : x - w}px,${y}px)`;
      n.el.style.opacity = o;
      const x0 = p ? p.x + side * p.w : 0, y0 = p ? p.y + p.a : 0, y1 = y + a, mid = p ? (x0 + x) / 2 : side * (rootW / 2 + (Math.abs(x) - rootW / 2) * 0.35);
      n.path.setAttribute('d', `M${x0} ${y0}C${mid} ${y0} ${mid} ${y1} ${x} ${y1}L${x + side * w * Math.min(1, o * 1.2)} ${y1}`);
      n.path.style.opacity = o;
    }
  }

  function settle() {
    for (const n of inner) n.ul.hidden = !n.open;
  }

  function move(target, ms = 520) {
    cancelAnimationFrame(frame);
    for (const n of inner) n.ul.hidden = false;
    const v0 = { ...view }, t0 = performance.now();
    for (const n of nodes) { n.x0 = n.x; n.y0 = n.y; n.o0 = n.o; n.o1 = shown(n) ? 1 : 0; }
    const step = (now) => {
      const t = still.matches ? 1 : Math.min(1, Math.max(0, (now - t0) / ms)), e = 1 - (1 - t) ** 4;
      for (const n of nodes) {
        n.x = n.x0 + (n.tx - n.x0) * e; n.y = n.y0 + (n.ty - n.y0) * e; n.o = n.o0 + (n.o1 - n.o0) * e;
      }
      for (const key of ['x', 'y', 'k']) view[key] = v0[key] + (target[key] - v0[key]) * e;
      draw();
      if (t < 1) frame = requestAnimationFrame(step); else settle();
    };
    step(still.matches ? t0 + ms : t0);
  }
  // Drags and zooms take over from a movement that is still running.
  function finish() {
    cancelAnimationFrame(frame);
    for (const n of nodes) { n.x = n.tx; n.y = n.ty; n.o = shown(n) ? 1 : 0; }
    settle();
    draw();
  }

  /** The part of the stage that nothing covers. */
  const free = () => {
    const nav = document.querySelector('.nav').offsetHeight, foot = document.querySelector('.mm-foot').offsetHeight;
    const pad = narrow ? 18 : 40;
    return { l: pad, t: nav + 10, r: stage.clientWidth - pad, b: stage.clientHeight - foot - 10 };
  };
  const box = (list, withRoot) => {
    const b = withRoot ? { l: -rootW / 2, r: rootW / 2, t: -rootH / 2, b: rootH / 2 } : { l: 1e9, r: -1e9, t: 1e9, b: -1e9 };
    for (const n of list) {
      const x = n.side > 0 ? n.tx : n.tx - n.w;
      // Leave room for the counter at the end of the line.
      b.l = Math.min(b.l, x - (n.side < 0 ? 26 : 0)); b.r = Math.max(b.r, x + n.w + (n.side > 0 ? 26 : 0));
      b.t = Math.min(b.t, n.ty); b.b = Math.max(b.b, n.ty + n.h);
    }
    return b;
  };
  function fit() {
    const b = box(nodes.filter(shown), true), f = free();
    const k = Math.max(MIN, Math.min(1.15, (f.r - f.l) / (b.r - b.l), (f.b - f.t) / (b.b - b.t)));
    return { k, x: (f.l + f.r) / 2 - ((b.l + b.r) / 2) * k, y: (f.t + f.b) / 2 - ((b.t + b.b) / 2) * k };
  }
  /** Bring an item and what it opened into view, starting from where the item is now. */
  function reveal(n) {
    const kids = n.open ? n.kids : [], f = free();
    const b = box([n, ...kids, ...kids.flatMap((k) => (k.open ? k.kids : []))], false);
    const need = Math.min((f.r - f.l) / (b.r - b.l), (f.b - f.t) / (b.b - b.t));
    const k = Math.min(view.k, Math.max(need, 0.7));
    let x = view.x + n.x * view.k - n.tx * k, y = view.y + n.y * view.k - n.ty * k;
    const into = (at, lo, hi, a, z) => {
      if ((z - a) * k > hi - lo) return lo - a * k;
      return Math.min(Math.max(at, lo - a * k), hi - z * k);
    };
    x = into(x, f.l, f.r, b.l, b.r); y = into(y, f.t, f.b, b.t, b.b);
    return { k, x, y };
  }

  function sync() {
    for (const n of inner) { n.button.setAttribute('aria-expanded', n.open); n.el.classList.toggle('open', n.open); }
    const all = tools.querySelector('[data-do=all]');
    all.textContent = inner.every((n) => n.open) ? all.dataset.close : all.dataset.open;
  }
  function toggle(n) {
    n.open = !n.open;
    // A small screen fits one open branch at a time.
    if (narrow && n.open) for (const m of inner) if (m !== n && m.level === n.level && m.parent === n.parent) m.open = false;
    sync(); layout(); move(reveal(n));
  }

  const zoom = (k, cx, cy) => {
    k = Math.max(MIN, Math.min(MAX, k));
    return { k, x: cx - ((cx - view.x) * k) / view.k, y: cy - ((cy - view.y) * k) / view.k };
  };
  tools.addEventListener('click', (e) => {
    const what = e.target.closest('button')?.dataset.do;
    if (!what) return;
    if (what === 'fit') return move(fit());
    if (what === 'all') {
      const open = !inner.every((n) => n.open);
      for (const n of inner) n.open = open;
      sync(); layout();
      return move(fit());
    }
    move(zoom(view.k * (what === 'in' ? 1.35 : 1 / 1.35), stage.clientWidth / 2, stage.clientHeight / 2), 260);
  });

  // Drag with one pointer, pinch with two.
  const down = new Map();
  let dragged = false, start = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    if (down.size === 0) { dragged = false; start = { x: e.clientX, y: e.clientY }; }
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  addEventListener('pointermove', (e) => {
    const p = down.get(e.pointerId);
    if (!p) return;
    if (!dragged) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5) return;
      dragged = true;
      stage.classList.add('drag');
      finish();
    }
    const other = [...down].find(([id]) => id !== e.pointerId)?.[1];
    const top = stage.getBoundingClientRect().top;
    if (other) {
      const before = Math.hypot(p.x - other.x, p.y - other.y), now = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      view = zoom((view.k * now) / Math.max(1, before), (e.clientX + other.x) / 2, (e.clientY + other.y) / 2 - top);
      view.x += (e.clientX - p.x) / 2; view.y += (e.clientY - p.y) / 2;
    } else { view.x += e.clientX - p.x; view.y += e.clientY - p.y; }
    p.x = e.clientX; p.y = e.clientY;
    draw();
  });
  for (const type of ['pointerup', 'pointercancel']) {
    addEventListener(type, (e) => { down.delete(e.pointerId); if (down.size === 0) stage.classList.remove('drag'); });
  }
  // The click at the end of a drag must not open an item. Keyboard clicks have detail 0.
  stage.addEventListener('click', (e) => { if (dragged && e.detail) e.stopPropagation(); }, true);
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    finish();
    const unit = e.deltaMode ? 16 : 1;
    if (e.ctrlKey || e.metaKey) view = zoom(view.k * Math.exp(-e.deltaY * unit * 0.01), e.clientX, e.clientY - stage.getBoundingClientRect().top);
    else { view.x -= (e.shiftKey ? e.deltaY || e.deltaX : e.deltaX) * unit; view.y -= e.shiftKey ? 0 : e.deltaY * unit; }
    draw();
  }, { passive: false });
  stage.addEventListener('focusin', (e) => {
    const n = inner.find((m) => m.button === e.target);
    if (n && e.target.matches(':focus-visible')) move(reveal(n), 260);
  });

  function begin() {
    stage.classList.add('on');
    measure();
    for (const n of nodes) n.open = !narrow && n.level === 1 && !!n.ul;
    sync(); layout();
    for (const n of nodes) { n.x = 0; n.y = -n.a; n.o = 0; }
    view = fit();
    tools.hidden = false;
    move(fit(), 1100);
  }
  // Item sizes depend on the typefaces. Give up waiting after a while.
  Promise.race([
    Promise.all(['400 30px "Libre Caslon Condensed"', '500 16px "Instrument Sans"', '400 14px "Instrument Sans"'].map((f) => document.fonts.load(f))),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {}).then(() => {
    begin();
    let width = stage.clientWidth, height = stage.clientHeight;
    addEventListener('resize', () => {
      if (stage.clientWidth === width && stage.clientHeight === height) return;
      width = stage.clientWidth; height = stage.clientHeight;
      measure(); layout(); move(fit(), 0.001);
    });
  });
}
