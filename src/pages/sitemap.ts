export interface SitemapEntry {
  path: string;
  /** YYYY-MM-DD. Omitted when unknown: search engines distrust made-up dates. */
  lastmod?: string | null;
}

export function renderSitemap(entries: SitemapEntry[], baseUrl: string): string {
  const urls = entries.map(
    ({ path, lastmod }) => `  <url>
    <loc>${baseUrl}${path}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}
  </url>`
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
}
