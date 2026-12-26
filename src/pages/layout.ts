import { SITE_URL, escapeHtml, jsonLdScript } from "../utils/seo.js";

export interface Crumb {
  name: string;
  /** Omitted for the current page. */
  path?: string;
}

const FAVICON = `<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>📚</text></svg>">`;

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

  <!-- Favicon -->
  ${FAVICON}

  <!-- Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">`;
}

export function renderBreadcrumb(crumbs: Crumb[]): string {
  return `<nav class="breadcrumb" aria-label="Breadcrumb">
      ${crumbs
        .map((c) => (c.path ? `<a href="${c.path}">${escapeHtml(c.name)}</a>` : escapeHtml(c.name)))
        .join(" &rsaquo; ")}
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

export const FOOTER = `<footer>
    <div class="container">
      <div class="footer-content">
        <div class="footer-brand"><a href="/">Books for Agents</a></div>
        <div class="footer-links">
          <a href="/books">All books</a>
          <a href="/topics">Topics</a>
          <a href="/guides/book-summaries-mcp-server">MCP setup</a>
          <a href="https://github.com/danpalmieri/books-for-agents" target="_blank">GitHub</a>
          <a href="https://modelcontextprotocol.io" target="_blank">MCP Docs</a>
        </div>
      </div>
    </div>
  </footer>`;

const STYLES = `
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
    :root {
      --bg: #0a0a0a; --bg-surface: #111113; --bg-elevated: #18181b;
      --border: #222225; --text: #e5e5e7; --text-secondary: #a0a0a5;
      --accent: #00d4aa; --accent-hover: #00f0c0;
      --font-sans: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
      --font-mono: "JetBrains Mono", "Fira Code", monospace;
    }
    body { font-family: var(--font-sans); background: var(--bg); color: var(--text); line-height: 1.6; -webkit-font-smoothing: antialiased; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { color: var(--accent-hover); }
    .container { max-width: 960px; margin: 0 auto; padding: 0 24px; }
    .breadcrumb { padding: 20px 0; font-size: 14px; color: var(--text-secondary); border-bottom: 1px solid var(--border); }
    .breadcrumb a { color: var(--text-secondary); }
    main { padding: 48px 0 80px; }
    h1 { font-size: clamp(28px, 5vw, 40px); font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
    h2 { font-size: 22px; font-weight: 700; margin: 48px 0 16px; }
    h2 a { color: var(--text); }
    h3 { font-size: 16px; font-weight: 600; margin: 24px 0 8px; }
    p, li { color: var(--text-secondary); }
    main p { margin: 12px 0; }
    main ul, main ol { padding-left: 22px; }
    main li { margin: 6px 0; }
    .intro { font-size: 17px; max-width: 720px; }
    .pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 24px; }
    .pills a { padding: 6px 14px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg-surface); font-size: 14px; color: var(--text); }
    .pills a:hover { border-color: var(--accent); }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 16px; margin-top: 24px; }
    .card { display: block; padding: 20px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-surface); }
    .card:hover { border-color: var(--accent); }
    .card strong { display: block; color: var(--text); font-weight: 600; line-height: 1.35; }
    .card span { display: block; color: var(--text-secondary); font-size: 14px; margin-top: 4px; }
    .byline { font-size: 14px; }
    pre { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: 8px; padding: 16px; overflow-x: auto; margin: 12px 0; }
    code { font-family: var(--font-mono); font-size: 13px; color: var(--text); }
    footer { border-top: 1px solid var(--border); padding: 40px 0; }
    .footer-content { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 20px; }
    .footer-brand a { font-weight: 600; font-size: 14px; color: var(--text); }
    .footer-links { display: flex; flex-wrap: wrap; gap: 24px; }
    .footer-links a { font-size: 13px; color: var(--text-secondary); }`;

export function renderPage(options: {
  title: string;
  description: string;
  path: string;
  crumbs: Crumb[];
  body: string;
}): string {
  return `<!doctype html>
<html lang="en">
<head>
  ${renderHead(options)}
  ${breadcrumbJsonLd(options.crumbs)}
  <style>${STYLES}
  </style>
</head>
<body>
  <div class="container">
    ${renderBreadcrumb(options.crumbs)}
    <main>
      ${options.body}
    </main>
  </div>
  ${FOOTER}
</body>
</html>`;
}
