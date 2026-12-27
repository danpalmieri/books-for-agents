import type { Book } from "../types.js";
import { localePath } from "../i18n/lang.js";
import type { Lang } from "../i18n/lang.js";
import { UI } from "../i18n/ui.js";
import { escapeHtml, fitTitle, mindMapPath, truncate } from "../utils/seo.js";
import type { MindNode } from "../utils/mind-map.js";
import { breadcrumbJsonLd, coverSlot, renderDocument, renderHead, shortTitle } from "./layout.js";
import { isCategory } from "./hubs.js";

function renderNodes(nodes: MindNode[]): string {
  return `<ul>${nodes
    .map(
      ({ label, note, children }) =>
        `<li><div class="mm-n"><span class="mm-t">${escapeHtml(label)}</span>${note ? `<span class="vh">: </span><small>${escapeHtml(note)}</small>` : ""}</div>${children.length > 0 ? renderNodes(children) : ""}</li>`
    )
    .join("")}</ul>`;
}

/**
 * The map is a nested list that reads on its own. public/mind-map.js lays the
 * same elements out as a map. `langs` are the languages this map exists in.
 */
export function renderMindMapPage(book: Book, branches: MindNode[], lang: Lang, langs: Lang[]): string {
  const t = UI[lang].mindMap;
  const m = book.metadata;
  const short = shortTitle(m.title);
  const path = mindMapPath(m.slug);
  const bookPath = `/books/${m.slug}`;

  return renderDocument({
    lang,
    path,
    langs,
    theme: isCategory(m.category) ? m.category : undefined,
    footer: false,
    head: `${renderHead({
      title: fitTitle(t.titles(short)),
      description: truncate(t.description(short, m.author, branches.map((b) => b.label).join(", "))),
      lang,
      path,
      langs,
      ogType: "article",
    })}
  ${breadcrumbJsonLd(
    [
      { name: "Books for Agents", path: "/" },
      { name: UI[lang].books, path: "/books" },
      { name: short, path: bookPath },
      { name: t.name },
    ],
    lang
  )}
  <script src="/mind-map.js" defer></script>`,
    body: `<main id="main" class="mm">
    <div class="mm-stage" id="mm">
      <div class="mm-cv">
        <div class="mm-root">${coverSlot(m)}</div>
        ${renderNodes(branches)}
      </div>
    </div>
    <div class="mm-foot">
      <div>
        <h1>${escapeHtml(short)}<span class="vh">: ${t.name.toLowerCase()}</span></h1>
        <p>${escapeHtml(m.author)}. <a href="${localePath(lang, bookPath)}">${t.readSummary}</a></p>
      </div>
      <div class="mm-tools" id="mm-tools" hidden>
        <button type="button" data-do="all" data-open="${t.openAll}" data-close="${t.closeAll}">${t.openAll}</button>
        <button type="button" data-do="fit">${t.fit}</button>
        <button type="button" data-do="out" aria-label="${t.zoomOut}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12"/></svg></button>
        <button type="button" data-do="in" aria-label="${t.zoomIn}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12"/></svg></button>
      </div>
    </div>
  </main>`,
  });
}
