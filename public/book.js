// Book page: the cover turns with the pointer, the index follows the reader.
{
  const $ = (id) => document.getElementById(id);
  const top = document.querySelector('.bk-top'), vol = document.querySelector('.vol');
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    top.addEventListener('pointermove', (e) => {
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      vol.style.transform = `rotateY(${-24 + x * 22}deg) rotateX(${4 - y * 10}deg)`;
    });
  }

  const links = [...$('toc').querySelectorAll('a')], heads = links.map((a) => $(a.hash.slice(1)));
  const mark = () => {
    let n = 0;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * 0.4) n = i; });
    links.forEach((a, i) => (i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', mark, { passive: true });
  mark();

  const md = $('md');
  $('md-open').addEventListener('click', () => md.showModal());
  $('md-close').addEventListener('click', () => md.close());
  md.addEventListener('click', (e) => { if (e.target === md) md.close(); });
  $('md-copy').addEventListener('click', () => copyText($('md-copy'), $('md-raw').textContent));

  // The PDF is this page printed with the print styles of site.css. The browser
  // names the file after the page title. The page may be older than this script.
  const pdf = $('pdf'), title = document.title;
  if (pdf && window.print) {
    pdf.hidden = false;
    pdf.addEventListener('click', () => print());
    const { t, a } = document.querySelector('.vol .cov').dataset;
    addEventListener('beforeprint', () => (document.title = `${t} - ${a}`));
    addEventListener('afterprint', () => (document.title = title));
  }
}
