import { SITE_URL, escapeHtml, jsonLdScript } from "../utils/seo.js";

export interface Crumb {
  name: string;
  /** Omitted for the current page. */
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

export function renderHead(options: {
  title: string;
  description: string;
  path: string;
  ogType?: "website" | "article";
}): string {
  const title = escapeHtml(options.title);
  const description = escapeHtml(options.description);
  const url = `${SITE_URL}${options.path}`;

  return `<meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">

  <!-- OG -->
  <meta property="og:site_name" content="Books for Agents">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="${options.ogType ?? "website"}">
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

export function renderBreadcrumb(crumbs: Crumb[]): string {
  return `<nav class="breadcrumb" aria-label="Breadcrumb">
      ${crumbs
        .map((c) => (c.path ? `<a href="${c.path}">${escapeHtml(c.name)}</a>` : `<span>${escapeHtml(c.name)}</span>`))
        .join(" / ")}
    </nav>`;
}

export function breadcrumbJsonLd(crumbs: Crumb[]): string {
  return jsonLdScript({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.path ? `${SITE_URL}${c.path}` : undefined,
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

export const NAV = `<header class="nav">
    <a class="mark" href="/">Books for Agents</a>
    <nav aria-label="Main">
      <a href="/books">Library</a>
      <a href="/topics">Topics</a>
      <a href="/guides/book-summaries-mcp-server">Connect</a>
      <a class="ext" href="https://github.com/danpalmieri/books-for-agents">GitHub</a>
    </nav>
  </header>`;

export const FOOTER = `<footer>
    <div class="foot">
      <p>Made by <a href="https://x.com/dlpalmieri">Dan Palmieri</a> and community. All summaries are original analyses and structured insights, not reproductions of copyrighted content. Code is MIT licensed. Content is CC BY-SA 4.0.</p>
      <nav aria-label="Footer">
        <a href="/books">All books</a>
        <a href="/topics">Topics</a>
        <a href="/guides/book-summaries-mcp-server">MCP setup</a>
        <a href="https://github.com/danpalmieri/books-for-agents">GitHub</a>
        <a href="https://github.com/danpalmieri/books-for-agents/blob/main/.github/CONTRIBUTING.md">Contributing</a>
        <a href="https://modelcontextprotocol.io">MCP docs</a>
      </nav>
    </div>
    <div class="giant" aria-hidden="true">Books for Agents</div>
  </footer>`;

/** Full HTML document around a page's content. */
export function renderDocument(options: { head: string; body: string; theme?: Theme }): string {
  return `<!doctype html>
<html lang="en">
<head>
  ${options.head}
</head>
<body class="t-${options.theme ?? "lacquer"}">
  <a class="skip" href="#main">Skip to content</a>
  ${NAV}
  ${options.body}
  ${FOOTER}
</body>
</html>`;
}

/** Index and article pages: a colour band with the title, then content on paper. */
export function renderPage(options: {
  title: string;
  description: string;
  path: string;
  crumbs: Crumb[];
  heading: string;
  /** HTML. */
  intro: string;
  /** HTML. */
  body: string;
  theme?: Theme;
}): string {
  return renderDocument({
    theme: options.theme,
    head: `${renderHead(options)}
  ${breadcrumbJsonLd(options.crumbs)}`,
    body: `<main id="main">
    <div class="band">
      <div class="in">
        ${renderBreadcrumb(options.crumbs)}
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
