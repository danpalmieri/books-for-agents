import type { Book } from "../types.js";
import type { BookListing } from "../store/book-store.js";
import type { Topic } from "./topics.js";
import { LANGS, localePath } from "../i18n/lang.js";
import type { Lang } from "../i18n/lang.js";
import { topicsIn } from "../i18n/topics.js";
import { UI } from "../i18n/ui.js";
import { bookLink, coverSlot, renderPage, shortTitle } from "./layout.js";
import { SITE_URL, escapeHtml, jsonLdScript, authorsWithPages } from "../utils/seo.js";
import type { AuthorEntry } from "../utils/seo.js";
import { VALID_CATEGORIES } from "../utils/validation.js";

const HOME = { name: "Books for Agents", path: "/" };
const booksCrumb = (lang: Lang) => ({ name: UI[lang].books, path: "/books" });

export function isCategory(value: string): value is (typeof VALID_CATEGORIES)[number] {
  return (VALID_CATEGORIES as readonly string[]).includes(value);
}

/** One book with its cover beside the text. */
function entry(book: BookListing, lang: Lang, html: string): string {
  const { attrs, note } = bookLink(book, lang);
  return `<section class="entry">
      ${coverSlot(book)}
      <div>
      <h2><a ${attrs}>${escapeHtml(book.title)}</a></h2>
      ${html}
      <p><a ${attrs}>${escapeHtml(UI[lang].readSummary(shortTitle(book.title)))}${note}</a></p>
      </div>
    </section>`;
}

export function renderCards(books: BookListing[], lang: Lang): string {
  return `<div class="cards">
        ${books
          .map((b) => {
            const { attrs, note } = bookLink(b, lang);
            return `<a class="card" ${attrs}>${coverSlot(b)}<strong>${escapeHtml(b.title)}</strong><span>${escapeHtml(b.author)}${note}</span></a>`;
          })
          .join("\n        ")}
      </div>`;
}

/** Books in this language first, then the ones that only exist in English. */
function cardGroups(books: BookListing[], lang: Lang): string {
  const translated = books.filter((b) => b.lang === lang);
  const rest = books.filter((b) => b.lang !== lang);
  return [
    translated.length > 0 ? renderCards(translated, lang) : "",
    rest.length > 0 ? `<h3>${UI[lang].untranslated}</h3>\n      ${renderCards(rest, lang)}` : "",
  ].join("\n      ");
}

/** `path` has no language prefix. */
function pills(links: { name: string; path: string }[], lang: Lang): string {
  return `<div class="pills">${links
    .map((l) => `<a href="${localePath(lang, l.path)}">${escapeHtml(l.name)}</a>`)
    .join("")}</div>`;
}

function itemList(books: BookListing[]): string {
  return jsonLdScript({
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: books.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: b.title,
      url: `${SITE_URL}${localePath(b.lang, `/books/${b.slug}`)}`,
    })),
  });
}

export function renderBooksIndex(books: BookListing[], lang: Lang): string {
  const t = UI[lang];
  const authors = authorsWithPages(books, lang);
  const groups = VALID_CATEGORIES.map((category) => ({
    category,
    books: books.filter((b) => b.category === category),
  })).filter((g) => g.books.length > 0);

  return renderPage({
    lang,
    path: "/books",
    langs: LANGS,
    title: t.index.title,
    description: t.index.description(books.length),
    crumbs: [HOME, { name: t.books }],
    theme: "self-improvement",
    heading: t.index.heading,
    intro: t.index.introHtml(books.length, localePath(lang, "/guides/book-summaries-mcp-server")),
    body: `<h2>${t.index.byTopic}</h2>
      ${pills(topicsIn(lang).map((topic) => ({ name: topic.name, path: `/topics/${topic.slug}` })), lang)}
      ${groups
        .map(
          (g) => `<h2><a href="${localePath(lang, `/categories/${g.category}`)}">${t.categories[g.category].name}</a></h2>
      ${cardGroups(g.books, lang)}`
        )
        .join("\n      ")}
      ${
        authors.length > 0
          ? `<h2>${t.index.authors}</h2>
      ${pills(authors.map((a) => ({ name: a.name, path: `/authors/${a.slug}` })), lang)}`
          : ""
      }
      ${itemList(groups.flatMap((g) => g.books))}`,
  });
}

export function renderCategoryPage(
  category: (typeof VALID_CATEGORIES)[number],
  books: BookListing[],
  lang: Lang
): string {
  const t = UI[lang];
  const { name, intro } = t.categories[category];
  const title = t.category.title(name);
  return renderPage({
    lang,
    path: `/categories/${category}`,
    langs: LANGS,
    title,
    description: intro,
    crumbs: [HOME, booksCrumb(lang), { name }],
    theme: category,
    heading: lang === "en" ? `${name} book summaries` : title,
    intro,
    body: `${cardGroups(books, lang)}
      <h2>${t.category.other}</h2>
      ${pills(
        VALID_CATEGORIES.filter((c) => c !== category).map((c) => ({
          name: t.categories[c].name,
          path: `/categories/${c}`,
        })),
        lang
      )}
      ${itemList(books)}`,
  });
}

/** `langs` are the languages in which this author has a page. */
export function renderAuthorPage(author: AuthorEntry, lang: Lang, langs: Lang[]): string {
  const t = UI[lang].author;
  const titles = author.books.map((b) => shortTitle(b.title)).join(", ");
  return renderPage({
    lang,
    path: `/authors/${author.slug}`,
    langs,
    title: t.title(author.name),
    description: t.description(author.books.length, author.name, titles),
    crumbs: [HOME, booksCrumb(lang), { name: author.name }],
    heading: lang === "en" ? `${author.name} book summaries` : t.title(author.name),
    intro: t.intro(author.books.length),
    body: `${author.books
        .map((b) => entry(b, lang, b.oneLiner ? `<p>${escapeHtml(b.oneLiner)}</p>` : ""))
        .join("\n      ")}
      ${itemList(author.books)}`,
  });
}

export function renderTopicsIndex(lang: Lang): string {
  const t = UI[lang];
  return renderPage({
    lang,
    path: "/topics",
    langs: LANGS,
    title: t.topicsIndex.title,
    description: t.topicsIndex.description,
    crumbs: [HOME, { name: t.topics }],
    theme: "technology",
    heading: t.topicsIndex.heading,
    intro: t.topicsIndex.intro,
    body: `<div class="topics">
        ${topicsIn(lang).map(
          (topic) =>
            `<a href="${localePath(lang, `/topics/${topic.slug}`)}"><strong>${escapeHtml(topic.name)}</strong><span>${t.booksCount(topic.books.length)}</span></a>`
        ).join("\n        ")}
      </div>`,
  });
}

/** Names of the frameworks a summary covers, read from its `### ` headings. */
export function frameworkNames(book: Book): string[] {
  return [...book.sections.frameworks.matchAll(/^###[ \t]+(.+)$/gm)]
    .map((m) => m[1].replace(/[*_`]/g, "").trim())
    .filter((name) => !/^(glossary|glossário|glosario)/i.test(name))
    .slice(0, 6);
}

/**
 * `listings` is the catalog in `lang`; `books` holds the picks that exist in
 * that language, by slug. The others are listed without their frameworks.
 */
export function renderTopicPage(
  topic: Topic,
  listings: BookListing[],
  books: Map<string, Book>,
  lang: Lang
): string {
  const t = UI[lang];
  const bySlug = new Map(listings.map((b) => [b.slug, b]));
  const picks = topic.books.flatMap(({ slug, note }) => {
    const listing = bySlug.get(slug);
    return listing ? [{ listing, note }] : [];
  });

  return renderPage({
    lang,
    path: `/topics/${topic.slug}`,
    langs: LANGS.filter((l) => topicsIn(l).some((other) => other.slug === topic.slug)),
    title: topic.heading,
    description: topic.description,
    crumbs: [HOME, { name: t.topics, path: "/topics" }, { name: topic.name }],
    theme: "technology",
    heading: topic.heading,
    intro: escapeHtml(topic.intro),
    body: `${picks
        .map(({ listing, note }) => {
          const book = books.get(listing.slug);
          const frameworks = book ? frameworkNames(book) : [];
          return entry(
            listing,
            lang,
            `<p class="byline">${escapeHtml(t.topic.by(listing.author))}</p>
      <p>${escapeHtml(note)}</p>
      ${
        frameworks.length > 0
          ? `<h3>${t.topic.frameworks}</h3>
      <ul>${frameworks.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>`
          : ""
      }`
          );
        })
        .join("\n      ")}
      <h2>${t.topic.other}</h2>
      ${pills(
        topicsIn(lang)
          .filter((other) => other.slug !== topic.slug)
          .map((other) => ({ name: other.name, path: `/topics/${other.slug}` })),
        lang
      )}
      ${itemList(picks.map(({ listing }) => listing))}`,
  });
}
