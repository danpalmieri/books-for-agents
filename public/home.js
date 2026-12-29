// Home page: live search, library filter, setup tabs and the 3D shelf.
{
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const { lang, books } = JSON.parse($('catalog').textContent);
  const bySlug = Object.fromEntries(books.map((b) => [b.s, b]));
  const press = (buttons, active) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === active)));

  // Ask
  let asked = 0;
  async function ask(query) {
    const id = ++asked;
    $('ans').setAttribute('aria-busy', 'true');
    let results;
    try {
      const res = await fetch('/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'search_books', arguments: { query, limit: 3, language: lang } } }),
      });
      results = JSON.parse((await res.json()).result.content[0].text).results ?? [];
    } catch {
      results = null;
    }
    if (id !== asked) return;
    $('ans').removeAttribute('aria-busy');
    if (!results?.length) {
      $('ans').replaceChildren(el('p', { className: 'miss', textContent: results ? TEXT.noAnswer : TEXT.searchFailed }));
      return;
    }
    $('ans').replaceChildren(
      ...results.map((r) => {
        const b = { s: r.slug, t: r.title.split(': ')[0], a: r.author, c: r.category };
        const text = el('div', {}, el('h3', { textContent: b.t }), el('div', { className: 'by' }, el('span', { textContent: b.a }), el('b', { textContent: r.relevanceScore.toFixed(2) })));
        if (r.oneLiner) text.append(el('p', { textContent: r.oneLiner }));
        return el('a', { className: 'hit', href: bySlug[b.s]?.u ?? `/books/${b.s}` }, drawCover(b, 340), text);
      }),
    );
  }
  const questions = [...$('qs').children];
  questions.forEach((b) => b.addEventListener('click', () => { press(questions, b); $('q').value = ''; ask(b.textContent); }));
  $('ask-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('q').value.trim();
    if (!q) return $('q').focus();
    press(questions, null);
    ask(q);
  });
  // The first question is asked when the section comes near the screen.
  const near = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    near.disconnect();
    if (!asked) coverFonts.then(() => { if (!asked) questions[0].click(); });
  }, { rootMargin: '500px' });
  near.observe($('ask'));

  // Library
  const cats = [...$('cats').children];
  const MOST = 24; // titles shown at once
  let category = 'all';
  function filter() {
    const q = $('find').value.trim().toLowerCase();
    // With no search, only the featured books. A search covers the whole catalog, and
    // the slug lets a translated book be found by its English title.
    const found = books.filter((b) => (category === 'all' ? q || b.p === 2 : b.c === category && (q || b.p)) && `${b.f} ${b.a} ${b.s.replaceAll('-', ' ')}`.toLowerCase().includes(q));
    const list = found.slice(0, MOST);
    $('wall').replaceChildren(...list.flatMap((b, i) => {
      const a = el('a', { href: b.u, textContent: b.t });
      return i ? [el('i', { textContent: '/' }), ' ', a] : [a];
    }), ...(found.length > MOST ? [el('i', { textContent: '…' })] : []));
    $('none').hidden = list.length > 0;
  }
  cats.forEach((b) => b.addEventListener('click', () => { category = b.dataset.c; press(cats, b); $('see').textContent = b.dataset.more; $('see').href = b.dataset.href; filter(); }));
  $('find').addEventListener('input', filter);

  const peek = $('peek'), covers = {}, mouse = matchMedia('(hover: hover) and (pointer: fine)');
  let shown = '';
  $('wall').addEventListener('pointermove', (e) => {
    const a = e.target.closest('a');
    if (!a || !mouse.matches) return peek.classList.remove('on');
    const slug = a.pathname.split('/').pop();
    if (shown !== slug) { shown = slug; peek.replaceChildren((covers[slug] ??= drawCover(bySlug[slug], 420))); }
    const x = Math.min(innerWidth - 230, e.clientX + 28);
    const y = e.clientY > 352 ? e.clientY - 340 : Math.min(innerHeight - 330, e.clientY + 30);
    peek.style.transform = `translate(${x}px,${y}px) rotate(${Math.max(-6, Math.min(6, e.movementX * 0.5))}deg)`;
    peek.classList.add('on');
  });
  $('wall').addEventListener('pointerleave', () => peek.classList.remove('on'));

  // Connect
  const tabs = [...$('tabs').children], panes = [...document.querySelectorAll('.pane')];
  tabs.forEach((b, i) => b.addEventListener('click', () => { press(tabs, b); panes.forEach((p, j) => (p.hidden = i !== j)); }));
  panes.forEach((p) => {
    const b = p.querySelector('.copy');
    b.addEventListener('click', () => copyText(b, p.querySelector('code').textContent));
  });

  // Shelf: a new draw from the whole catalog on every visit, taking the four cloths in turn.
  // It holds enough books for the row to run past both edges of the screen.
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const { clientWidth: sw, clientHeight: sh } = $('stage');
  const size = Math.max(48, Math.ceil(25 * (sw / sh) * Math.max(1, 880 / sh)), Math.ceil(innerWidth / 36));
  const piles = cats.slice(1).map((b) => shuffle(books.filter((x) => x.c === b.dataset.c)));
  const row = [];
  while (row.length < size && piles.some((p) => p.length)) row.push(...shuffle(piles.flatMap((p) => p.splice(0, 1))));
  const start = Math.floor(row.length / 2);

  // Without WebGL, the same books stand as a flat row.
  function flatShelf() {
    const n = Math.ceil(innerWidth / 36);
    const shelf = el('div', { className: 'flat' }, ...Array.from({ length: Math.min(n, row.length) }, (_, i) => {
      const c = el('canvas', { width: 128, height: 860 });
      return paint(c, row[i], 'color', 'spine');
    }));
    $('stage').replaceChildren(shelf);
  }
  let caption;
  addEventListener('load', () => coverFonts.then(() => {
    const s = el('script', { src: 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js', integrity: 'sha384-qOkzR5Ke/XkQxuGVJ9hpFEpDlcoLtWwVYhnJf06cLIZa2vaIptSqaubivErzmD5O', crossOrigin: 'anonymous' });
    s.onerror = flatShelf;
    s.onload = () => {
      const shelf = startShelf(row, start, (b) => {
        // The caption fades out, changes, and fades back in.
        $('now-link').href = b.u;
        $('now-link').classList.add('swap');
        clearTimeout(caption);
        caption = setTimeout(() => { $('now-t').textContent = b.t; $('now-a').textContent = b.a; $('now-link').classList.remove('swap'); }, 450);
      });
      if (!shelf) return flatShelf();
      $('now').hidden = false;
      $('next').addEventListener('click', shelf.next);
      $('prev').addEventListener('click', shelf.prev);
    };
    document.head.append(s);
  }));
}
