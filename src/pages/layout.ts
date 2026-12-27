import type { BookListing } from "../store/book-store.js";
import { LANGS, LANG_NAMES, localePath } from "../i18n/lang.js";
import type { Lang } from "../i18n/lang.js";
import { UI } from "../i18n/ui.js";
import { SITE_URL, escapeHtml, jsonLdScript } from "../utils/seo.js";

/** Where a page lives across languages. */
export interface Locale {
  lang: Lang;
  /** Path without the language prefix, the same in every language. */
  path: string;
  /** Every language this page exists in, `lang` included. */
  langs: readonly Lang[];
}

/** Values of <html lang>. hreflang uses the plain codes, so it reaches every country. */
const HTML_LANG: Record<Lang, string> = { en: "en", pt: "pt-BR", es: "es" };

export interface Crumb {
  name: string;
  /** Without the language prefix. Omitted for the current page. */
  path?: string;
}

/** Colour of a page's header band. Each category has its own book cloth. */
export type Theme = "lacquer" | "business" | "psychology" | "technology" | "self-improvement";

const FAVICON = `<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><path fill='%235b1220' d='M0 0h32v32H0z'/><path fill='%23efe8da' d='M6 7h6v19H6z'/><path fill='%23d59a93' d='M13 10h5v16h-5z'/><path fill='%23dcc48e' d='m19.5 8.5 4.8-1.3 4.7 17.5-4.8 1.3z'/></svg>">`;

const FONTS_AND_STYLES = `<link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Mono&family=Instrument+Sans:wght@400;500;600&family=Libre+Caslon+Condensed:wght@400;500&display=swap">
  <link rel="stylesheet" href="/site.css">
  <script src="/cover.js" defer></script>`;

export function renderHead(options: Locale & {
  title: string;
  description: string;
  ogType?: "website" | "article";
}): string {
  const title = escapeHtml(options.title);
  const description = escapeHtml(options.description);
  const urlIn = (lang: Lang) => `${SITE_URL}${localePath(lang, options.path)}`;
  const url = urlIn(options.lang);
  const alternates =
    options.langs.length > 1
      ? [
          ...options.langs.map((lang) => ({ code: lang as string, url: urlIn(lang) })),
          { code: "x-default", url: urlIn("en") },
        ]
          .map((a) => `\n  <link rel="alternate" hreflang="${a.code}" href="${a.url}">`)
          .join("")
      : "";

  return `<meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">${alternates}

  <!-- OG -->
  <meta property="og:site_name" content="Books for Agents">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="${options.ogType ?? "website"}">
  <meta property="og:locale" content="${UI[options.lang].ogLocale}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE_URL}/og.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${SITE_URL}/og.png">

  ${FAVICON}
  ${FONTS_AND_STYLES}`;
}

export function renderBreadcrumb(crumbs: Crumb[], lang: Lang): string {
  return `<nav class="breadcrumb" aria-label="${UI[lang].breadcrumb}">
      ${crumbs
        .map((c) => (c.path ? `<a href="${localePath(lang, c.path)}">${escapeHtml(c.name)}</a>` : `<span>${escapeHtml(c.name)}</span>`))
        .join(" / ")}
    </nav>`;
}

export function breadcrumbJsonLd(crumbs: Crumb[], lang: Lang): string {
  return jsonLdScript({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.path ? `${SITE_URL}${localePath(lang, c.path)}` : undefined,
    })),
  });
}

/** Title without its subtitle, as printed on covers. */
export function shortTitle(title: string): string {
  return title.split(": ")[0];
}

/**
 * Placeholder in the book's cloth colour. public/cover.js draws the cover on it.
 * Decorative: always next to the book's title in text.
 */
export function coverSlot(book: { slug: string; title: string; author: string; category: string }): string {
  return `<span class="cov" aria-hidden="true" data-s="${escapeHtml(book.slug)}" data-t="${escapeHtml(shortTitle(book.title))}" data-a="${escapeHtml(book.author)}" data-c="${escapeHtml(book.category)}"></span>`;
}

/** Link attributes and label for a book that may only exist in English. */
export function bookLink(book: BookListing, lang: Lang): { attrs: string; note: string } {
  const href = `href="${localePath(book.lang, `/books/${book.slug}`)}"`;
  return book.lang === lang
    ? { attrs: href, note: "" }
    : { attrs: `${href} hreflang="${book.lang}"`, note: ` (${UI[lang].englishOnly})` };
}

/** Links to this page in each language, or to that language's home when it has no version. */
function renderLanguages(page: Locale): string {
  return `<span class="langs" role="group" aria-label="${UI[page.lang].languageNav}">${LANGS.map((lang) =>
    lang === page.lang
      ? `<b aria-current="true" title="${LANG_NAMES[lang].native}">${lang.toUpperCase()}</b>`
      : `<a href="${localePath(lang, page.langs.includes(lang) ? page.path : "/")}" hreflang="${lang}" lang="${lang}" title="${LANG_NAMES[lang].native}">${lang.toUpperCase()}</a>`
  ).join("")}</span>`;
}

function renderNav(page: Locale): string {
  const t = UI[page.lang];
  const to = (path: string) => localePath(page.lang, path);
  return `<header class="nav">
    <a class="mark" href="${to("/")}">Books for Agents</a>
    <nav aria-label="${t.mainNav}">
      <a href="${to("/books")}">${t.library}</a>
      <a href="${to("/topics")}">${t.topics}</a>
      <a href="${to("/guides/book-summaries-mcp-server")}">${t.connect}</a>
      <a class="ext" href="https://github.com/danpalmieri/books-for-agents">GitHub</a>
      ${renderLanguages(page)}
    </nav>
  </header>`;
}

function renderFooter(lang: Lang): string {
  const t = UI[lang];
  const to = (path: string) => localePath(lang, path);
  return `<footer>
    <div class="foot">
      <p>${t.footerHtml}</p>
      <nav aria-label="${t.footer}">
        <a href="${to("/books")}">${t.allBooks}</a>
        <a href="${to("/topics")}">${t.topics}</a>
        <a href="${to("/guides/book-summaries-mcp-server")}">${t.mcpSetup}</a>
        <a href="https://github.com/danpalmieri/books-for-agents">GitHub</a>
        <a href="https://github.com/danpalmieri/books-for-agents/blob/main/.github/CONTRIBUTING.md">${t.contributing}</a>
        <a href="https://modelcontextprotocol.io">${t.mcpDocs}</a>
      </nav>
    </div>
    <div class="giant" aria-hidden="true">Books for Agents</div>
  </footer>`;
}

/** Full HTML document around a page's content. */
export function renderDocument(options: Locale & { head: string; body: string; theme?: Theme; footer?: boolean }): string {
  return `<!doctype html>
<html lang="${HTML_LANG[options.lang]}">
<head>
  ${options.head}
</head>
<body class="t-${options.theme ?? "lacquer"}">
  <a class="skip" href="#main">${UI[options.lang].skip}</a>
  ${renderNav(options)}
  ${options.body}
  ${options.footer === false ? "" : renderFooter(options.lang)}
  <script type="application/json" id="text">${JSON.stringify(UI[options.lang].client)}</script>
</body>
</html>`;
}

/** Index and article pages: a colour band with the title, then content on paper. */
export function renderPage(options: Locale & {
  title: string;
  description: string;
  crumbs: Crumb[];
  heading: string;
  /** HTML. */
  intro: string;
  /** HTML. */
  body: string;
  theme?: Theme;
}): string {
  const { lang, path, langs } = options;
  return renderDocument({
    lang,
    path,
    langs,
    theme: options.theme,
    head: `${renderHead(options)}
  ${breadcrumbJsonLd(options.crumbs, lang)}`,
    body: `<main id="main">
    <div class="band">
      <div class="in">
        ${renderBreadcrumb(options.crumbs, lang)}
        <h1>${escapeHtml(options.heading)}</h1>
        <p class="intro">${options.intro}</p>
      </div>
    </div>
    <div class="paper">
      <div class="in">
      ${options.body}
      </div>
    </div>
  </main>`,
  });
}
