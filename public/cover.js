// Draws the house edition of every book: cloth, foil plate and lettering.
const CLOTH = {
  business: { c: '#e5dccb', f: '#7a1424', on: '#26080d' },
  psychology: { c: '#c98b84', f: '#3a0a18', on: '#26080d' },
  technology: { c: '#16233f', f: '#d3dae6', on: '#efe8da' },
  'self-improvement': { c: '#143a2f', f: '#dcc48e', on: '#efe8da' },
};
// Written into every page by the server, in the page's language.
const TEXT = JSON.parse(document.getElementById('text').textContent);
const DISP = '"Libre Caslon Condensed", Baskerville, "Times New Roman", serif';

function rng(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weave(g, w, h, dark) {
  const depth = Math.min(1, w / 620) * (dark ? 0.1 : 0.075);
  const p = document.createElement('canvas');
  p.width = p.height = 256;
  const k = p.getContext('2d'), r = rng('cloth');
  // Loose threads in both directions, long enough that the repeat never shows.
  for (let i = 0; i < 5200; i++) {
    const l = 3 + r() * 9, across = r() > 0.5;
    k.fillStyle = `rgba(${r() > 0.5 ? '0,0,0' : '255,255,255'},${r() * depth})`;
    k.fillRect(Math.floor(r() * 256), Math.floor(r() * 256), across ? l : 1, across ? 1 : l);
  }
  g.fillStyle = g.createPattern(p, 'repeat');
  g.fillRect(0, 0, w, h);
}

// One family of plate per category; the slug picks its proportions.
function plate(g, b, x, y, s) {
  const r = rng(b.s), TAU = Math.PI * 2, R = s / 2;
  g.save();
  g.translate(x, y);
  g.lineWidth = s * 0.008;
  const kind = Math.floor(r() * 2), alt = rng(b.s + 'alt')() > 0.5;
  if (b.c === 'psychology') {
    const n = 9 + Math.floor(r() * 9), d = 0.16 + r() * 0.34, a = r() * TAU;
    if (kind && alt) {
      // Two sets of ripples that meet.
      g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
      for (const e of [-1, 1]) for (let i = 1; i <= n + 6; i++) {
        g.beginPath(); g.arc(Math.cos(a) * R * 0.5 * e, Math.sin(a) * R * 0.5 * e, (R * 1.6 * i) / (n + 6), 0, TAU); g.stroke();
      }
    } else if (kind) for (let i = 1; i <= n; i++) {
      const q = i / n, o = R * d * (1 - q);
      g.beginPath(); g.arc(Math.cos(a) * o, Math.sin(a) * o, R * q, 0, TAU); g.stroke();
    } else for (let i = 0; i < n * 2; i++) {
      const t = (i / (n * 2)) * TAU;
      g.beginPath(); g.ellipse(Math.cos(t) * R * 0.36, Math.sin(t) * R * 0.36, R * 0.62, R * (0.2 + d * 0.8), t, 0, TAU); g.stroke();
    }
  } else if (b.c === 'business') {
    const n = 5 + Math.floor(r() * 5), u = s / n;
    if (kind && alt) {
      // Nested arches, off centre.
      const o = (r() - 0.5) * 0.9;
      for (let i = 0; i < n + 3; i++) {
        const q = 1 - i / (n + 3), rr = R * q, cx = o * (R - rr);
        g.beginPath(); g.moveTo(cx - rr, R); g.lineTo(cx - rr, R - s * q + rr); g.arc(cx, R - s * q + rr, rr, Math.PI, TAU); g.lineTo(cx + rr, R); g.stroke();
      }
    } else if (!kind && alt) {
      // Stripes that turn a corner.
      const m = 4, t = s / m, q = 5;
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
        const across = r() > 0.5;
        for (let k = 0; k < q; k++) {
          const at = ((k + 0.25) * t) / q, th = (t / q) * 0.5;
          across ? g.fillRect(-R + i * t, -R + j * t + at, t, th) : g.fillRect(-R + i * t + at, -R + j * t, th, t);
        }
      }
    } else if (kind) for (let i = 0; i < n; i++) {
      const hh = s * Math.pow((i + 1) / n, 0.7 + r() * 0.8);
      g.fillRect(-R + i * u, R - hh, u * (0.3 + r() * 0.5), hh);
    } else for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const q = Math.floor(r() * 4), cx = -R + (i + (q % 2)) * u, cy = -R + (j + (q > 1 ? 1 : 0)) * u;
      g.beginPath(); g.moveTo(cx, cy);
      g.arc(cx, cy, u * 0.94, [0, 0.25, 0.75, 0.5][q] * TAU, [0.25, 0.5, 1, 0.75][q] * TAU); g.closePath();
      r() > 0.45 ? g.fill() : g.stroke();
    }
  } else if (b.c === 'technology') {
    const n = 12 + Math.floor(r() * 8), form = Math.floor(r() * 4);
    if (form === 2) {
      const m = 7 + Math.floor(r() * 4), u = s / m, fx = r() * m, fy = r() * m;
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
        const q = Math.max(0.08, 0.47 - Math.hypot(i - fx, j - fy) * 0.06);
        g.beginPath(); g.arc(-R + (i + 0.5) * u, -R + (j + 0.5) * u, u * q, 0, TAU); g.fill();
      }
    } else if (form === 3) {
      const m = 3 + Math.floor(r() * 2), u = s / m;
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) for (let k = 1; k <= 5; k++) {
        g.beginPath(); g.arc(-R + (i + ((i + j) % 2)) * u, -R + (j + (j % 2)) * u, (u * k) / 5.2, ((((i + j) % 2) ? 0.25 : 0) + (j % 2 ? ((i + j) % 2 ? 0.25 : 0.75) : 0)) * TAU, ((((i + j) % 2) ? 0.5 : 0.25) + (j % 2 ? ((i + j) % 2 ? 0.25 : 0.75) : 0)) * TAU); g.stroke();
      }
    } else if (form) for (let i = 0; i <= n; i++) {
      const q = (i / n) * s - R;
      g.beginPath(); g.moveTo(-R, q); g.lineTo(q, R); g.lineTo(R, -q); g.lineTo(-q, -R); g.closePath(); g.stroke();
    } else for (let i = 0; i < n; i++) {
      const q = 1 - i / n;
      g.save(); g.rotate(i * (0.05 + r() * 0.02)); g.strokeRect(-R * q * 0.8, -R * q * 0.8, R * 1.6 * q, R * 1.6 * q); g.restore();
    }
  } else {
    const n = 24 + 2 * Math.floor(r() * 12), amp0 = rng(b.s + 'ray')() * 0.16, hy = R * (0.05 + r() * 0.45), q = R * (0.26 + r() * 0.2);
    if (!kind && alt) {
      // A full sun with rays all around.
      g.beginPath(); g.arc(0, 0, q, 0, TAU); g.fill();
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU, e = R * (i % 2 ? 1 : 0.74 + amp0);
        g.beginPath(); g.moveTo(Math.cos(t) * q * 1.2, Math.sin(t) * q * 1.2); g.lineTo(Math.cos(t) * e, Math.sin(t) * e); g.stroke();
      }
    } else if (kind) {
      g.beginPath(); g.arc(0, hy, q, Math.PI, TAU); g.fill();
      for (let i = 0; i <= n; i++) {
        const t = Math.PI * (1 + i / n), e = R * (i % 2 ? 1 : 0.82);
        g.beginPath(); g.moveTo(Math.cos(t) * q * 1.18, hy + Math.sin(t) * q * 1.18); g.lineTo(Math.cos(t) * e, hy + Math.sin(t) * e); g.stroke();
      }
      for (let i = 0, yy = hy + s * 0.03; yy < R; i++, yy += s * (0.02 + i * 0.012)) { g.beginPath(); g.moveTo(-R, yy); g.lineTo(R, yy); g.stroke(); }
    } else {
      const amp = 0.05 + r() * 0.09, f = 1 + r() * 2, ph = r() * TAU;
      g.beginPath(); g.arc(R * (r() - 0.5), -R * 0.52, R * 0.3, 0, TAU); g.fill();
      for (let i = 0; i < 17; i++) {
        g.beginPath();
        for (let k = 0; k <= 60; k++) {
          const xx = -R + (k / 60) * s;
          g.lineTo(xx, -R * 0.06 + (i / 16) * R * 1.06 + Math.sin((k / 60) * TAU * f + ph + i * 0.16) * R * amp * (1.6 - i / 16));
        }
        g.stroke();
      }
    }
  }
  g.restore();
}

function lines(g, text, max) {
  const out = [];
  let l = '';
  for (const w of text.split(' ')) {
    if (l && g.measureText(l + ' ' + w).width > max) { out.push(l); l = w; } else l = l ? l + ' ' + w : w;
  }
  out.push(l);
  return out;
}

// mode: 'color' paints the book, 'mask' paints roughness and metalness for WebGL.
function paint(cv, b, mode, part) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, k = CLOTH[b.c], mask = mode === 'mask';
  g.fillStyle = mask ? 'rgb(0,235,0)' : k.c;
  g.fillRect(0, 0, w, h);
  if (!mask) weave(g, w, h, k.on !== '#26080d');
  g.fillStyle = g.strokeStyle = mask ? 'rgb(0,78,150)' : k.f;
  if (part === 'spine') {
    g.save();
    g.translate(w / 2, h * 0.09); g.rotate(Math.PI / 2);
    g.textBaseline = 'middle';
    let s = w * 0.5;
    const fit = (t, max) => { do { g.font = `500 ${s}px ${DISP}`; s -= 1; } while (g.measureText(t).width > max && s > 8); };
    fit(b.t, h * 0.66);
    g.fillText(b.t, 0, w * 0.03);
    g.restore();
    g.fillRect(0, h * 0.045, w, h * 0.0035); g.fillRect(0, h * 0.053, w, h * 0.0015);
    g.fillRect(0, h * 0.95, w, h * 0.0035); g.fillRect(0, h * 0.945, w, h * 0.0015);
    plate(g, b, w / 2, h * 0.875, Math.min(w * 0.6, h * 0.08));
    return cv;
  }
  const m = w * 0.075;
  g.lineWidth = w * 0.004; g.strokeRect(m, m, w - 2 * m, h - 2 * m);
  plate(g, b, w / 2, h * 0.36, w * 0.62);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  let s = w * 0.135, ls;
  do { g.font = `400 ${s}px ${DISP}`; ls = lines(g, b.t, w * 0.72); s -= w * 0.004; } while (ls.length > 3 || Math.max(...ls.map((l) => g.measureText(l).width)) > w * 0.74);
  const lh = s * 1.02, y0 = h * 0.755 - ((ls.length - 1) * lh) / 2;
  ls.forEach((l, i) => g.fillText(l, w / 2, y0 + i * lh));
  g.font = `400 ${w * 0.05}px ${DISP}`;
  const names = b.a.replace(/ \(.*/, '').split(', ');
  g.fillText(names.length > 2 ? `${names[0]} ${TEXT.andOthers}` : names.join(` ${TEXT.and} `), w / 2, h * 0.905, w * 0.76);
  if (!mask) {
    const e = g.createLinearGradient(0, 0, w * 0.07, 0);
    e.addColorStop(0, 'rgba(0,0,0,.18)'); e.addColorStop(0.45, 'rgba(0,0,0,.02)'); e.addColorStop(0.6, 'rgba(0,0,0,.2)'); e.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = e; g.fillRect(0, 0, w * 0.07, h);
  }
  return cv;
}

function drawCover(b, w = 480) {
  const c = document.createElement('canvas');
  c.width = w; c.height = Math.round(w * 1.5); c.className = 'cov';
  c.setAttribute('aria-hidden', 'true');
  return paint(c, b, 'color');
}

async function copyText(button, text) {
  const label = (button.dataset.label ??= button.textContent);
  try { await navigator.clipboard.writeText(text); button.textContent = TEXT.copied; } catch { button.textContent = TEXT.selectAndCopy; }
  setTimeout(() => (button.textContent = label), 1800);
}

// Canvas text needs the typeface loaded first. Give up waiting after a while.
const coverFonts = Promise.race([
  Promise.all([document.fonts.load(`400 40px ${DISP}`), document.fonts.load(`500 40px ${DISP}`)]),
  new Promise((r) => setTimeout(r, 2500)),
]).catch(() => {});

// Fill the placeholders that the server renders, as they come near the screen.
coverFonts.then(() => {
  const fill = (slot, scale) => {
    io.unobserve(slot);
    const { s, t, a, c } = slot.dataset;
    const cv = drawCover({ s, t, a, c }, Math.max(120, Math.min(900, Math.round(slot.offsetWidth * scale))));
    cv.className = '';
    slot.replaceChildren(cv);
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) fill(e.target, Math.min(2, devicePixelRatio || 1));
  }, { rootMargin: '400px' });
  document.querySelectorAll('span.cov[data-s]').forEach((x) => io.observe(x));
  // A printed book page includes covers that were never on screen.
  addEventListener('beforeprint', () => document.querySelectorAll('.bk-top .cov, .tx .cov').forEach((x) => x.firstChild || fill(x, 2)));
});
