import { Marked } from "marked";
import type { Book } from "../types.js";
import type { BookListing } from "../store/book-store.js";
import {
  SITE_URL,
  authorsWithPages,
  bookDescription,
  bookPageTitle,
  escapeHtml,
  jsonLdScript,
  relatedBooks,
  slugify,
  splitAuthors,
} from "../utils/seo.js";
import {
  breadcrumbJsonLd,
  coverSlot,
  renderBreadcrumb,
  renderDocument,
  renderHead,
  shortTitle,
} from "./layout.js";
import { CATEGORIES, isCategory } from "./hubs.js";

// Anyone can submit a summary, so raw HTML is shown as text and links keep to
// web addresses and pages of this site.
const markdown = new Marked({
  renderer: {
    html: ({ text }) => escapeHtml(text),
    image: ({ text }) => escapeHtml(text),
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      return /^(https?:\/\/|\/(?!\/))/i.test(href) ? `<a href="${escapeHtml(href)}">${text}</a>` : text;
    },
  },
});

function renderMarkdown(md: string, books: Map<string, BookListing>): string {
  const linked = md.replace(/\[\[([a-z0-9-]+)\]\]/g, (_, slug: string) => {
    const book = books.get(slug);
    return book ? `[${shortTitle(book.title).replace(/[[\]\\]/g, "\\$&")}](/books/${slug})` : slug;
  });
  return (
    (markdown.parse(linked, { async: false }) as string)
      .replace(/<p>(?=<strong>practical application)/gi, '<p class="pa">')
      .replace(/<table>/g, '<div class="tb"><table>')
      .replace(/<\/table>/g, "</table></div>")
      // "Connections" entries start with a link to a book: set them beside its cover.
      .replace(
        /<li>(?:<strong>)?<a href="\/books\/([a-z0-9-]+)">([^<]*)<\/a>(?:<\/strong>)?(?:\s*[:—–-]\s*)?([\s\S]*?)<\/li>/g,
        (li, slug: string, title: string, text: string) => {
          const book = books.get(slug);
          return book
            ? `<li class="rel">${coverSlot(book)}<div><a class="rel-t" href="/books/${slug}">${title}</a> ${text}</div></li>`
            : li;
        }
      )
  );
}

/** Give each chapter heading an id and list them for the side index. */
function addChapterIds(html: string): { html: string; chapters: { id: string; name: string }[] } {
  const chapters: { id: string; name: string }[] = [];
  const withIds = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner: string) => {
    const name = inner.replace(/<[^>]+>/g, "");
    const base = slugify(name) || "chapter";
    const id = chapters.some((c) => c.id === base) ? `${base}-${chapters.length + 1}` : base;
    chapters.push({ id, name });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: withIds, chapters };
}

/** `listings` is the whole catalog, used to name and pick links to other books. */
export function renderBookPage(book: Book, listings: BookListing[]): string {
  const m = book.metadata;
  const path = `/books/${m.slug}`;
  const bySlug = new Map(listings.map((b) => [b.slug, b]));

  // The page header already shows the title and the one-sentence summary.
  let content = book.content.replace(/^# .+\n*/, "");
  if (book.oneLiner) {
    content = content
      .replace(/^> \*\*[^*\n]*summary[^*\n]*\*\*.*\n+/i, "")
      .replace(/^## One-Sentence Summary\n+[^\n#]+\n+/im, "");
  }
  const { html: contentHtml, chapters } = addChapterIds(renderMarkdown(content, bySlug));

  const short = shortTitle(m.title);
  const subtitle = m.title.slice(short.length + 2);

  const authorPages = new Set(authorsWithPages(listings).map((a) => a.slug));
  const authorHtml = splitAuthors(m.author)
    .map((name) => {
      const slug = slugify(name);
      return authorPages.has(slug)
        ? `<a href="/authors/${slug}">${escapeHtml(name)}</a>`
        : escapeHtml(name);
    })
    .join(", ");

  const category = isCategory(m.category)
    ? { key: m.category, name: CATEGORIES[m.category].name, path: `/categories/${m.category}` }
    : null;

  const crumbs = [
    { name: "Books for Agents", path: "/" },
    { name: "Books", path: "/books" },
    ...(category ? [{ name: category.name, path: category.path }] : []),
    { name: short },
  ];

  const related = relatedBooks(m.slug, listings);
  const relatedHtml =
    related.length > 0
      ? `<section class="related">
      <div class="in">
        <h2>Related book summaries</h2>
        <div class="cards">
          ${related
            .map(
              (b) =>
                `<a class="card" href="/books/${b.slug}">${coverSlot(b)}<strong>${escapeHtml(b.title)}</strong><span>${escapeHtml(b.author)}</span></a>`
            )
            .join("\n          ")}
        </div>
      </div>
    </section>`
      : "";

  const bookJsonLd = jsonLdScript({
    "@context": "https://schema.org",
    "@type": "Book",
    name: m.title,
    author: splitAuthors(m.author).map((name) => ({ "@type": "Person", name })),
    datePublished: m.year ? String(m.year) : undefined,
    isbn: m.isbn || undefined,
    genre: m.category,
    url: `${SITE_URL}${path}`,
    description: book.oneLiner || undefined,
  });

  return renderDocument({
    theme: category?.key,
    head: `${renderHead({
      title: bookPageTitle(m.title, m.author),
      description: bookDescription(m.title, m.author, book.oneLiner),
      path,
      ogType: "article",
    })}
  ${bookJsonLd}
  ${breadcrumbJsonLd(crumbs)}
  <script src="/book.js" defer></script>`,
    body: `<main id="main">
    <div class="band bk-top">
      <div class="in">
        ${renderBreadcrumb(crumbs)}
        <div class="bk-grid">
          <div>
            <h1>${escapeHtml(short)}${subtitle ? `<span class="sub"><span class="vh">: </span>${escapeHtml(subtitle)}</span>` : ""}</h1>
            <p class="who">Book summary, by ${authorHtml}${m.year ? `, ${m.year}` : ""}</p>
            ${book.oneLiner ? `<p class="one">${escapeHtml(book.oneLiner)}</p>` : ""}
            ${m.tags.length > 0 ? `<p class="tags">${m.tags.map(escapeHtml).join(", ")}</p>` : ""}
          </div>
          <div class="tilt" aria-hidden="true"><div class="vol" style="--th:${Math.round(20 + Math.min(book.content.length, 27000) / 750)}px"><div class="bd"></div><div class="pg"></div>${coverSlot(m)}</div></div>
        </div>
      </div>
    </div>
    <div class="paper">
      <div class="in rd">
        <nav class="toc" id="toc" aria-label="Chapters">
          ${chapters.map((c) => `<a href="#${c.id}">${c.name}</a>`).join("\n          ")}
          <button type="button" id="md-open">View Markdown</button>
        </nav>
        <div class="tx">
          ${contentHtml}
        </div>
      </div>
    </div>
    ${relatedHtml}
  </main>
  <dialog id="md" aria-label="Markdown">
    <div class="md-bar"><strong>Markdown</strong><span><button type="button" id="md-copy">Copy</button><button type="button" id="md-close">Close</button></span></div>
    <pre id="md-raw">${escapeHtml(book.content)}</pre>
  </dialog>`,
  });
}
