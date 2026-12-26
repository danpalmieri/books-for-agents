export interface SitemapEntry {
  path: string;
}

export function renderSitemap(entries: SitemapEntry[], baseUrl: string): string {
  const urls = entries.map(
    ({ path }) => `  <url>
    <loc>${baseUrl}${path}</loc>
  </url>`
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
}
