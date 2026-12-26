import type { Book } from "../types.js";
import type { BookListing } from "../store/book-store.js";
import type { Topic } from "./topics.js";
import { TOPICS } from "./topics.js";
import { coverSlot, renderPage, shortTitle } from "./layout.js";
import { SITE_URL, escapeHtml, jsonLdScript, authorsWithPages } from "../utils/seo.js";
import type { AuthorEntry } from "../utils/seo.js";
import { VALID_CATEGORIES } from "../utils/validation.js";

const HOME = { name: "Books for Agents", path: "/" };
const BOOKS = { name: "Books", path: "/books" };

export const CATEGORIES: Record<
  (typeof VALID_CATEGORIES)[number],
  { name: string; intro: string }
> = {
  business: {
    name: "Business",
    intro:
      "Summaries of books on strategy, startups, leadership, marketing and money, with the frameworks each author uses to make decisions.",
  },
  psychology: {
    name: "Psychology",
    intro:
      "Summaries of books on how people think, form habits, learn and persuade each other, from cognitive bias to motivation.",
  },
  technology: {
    name: "Technology",
    intro:
      "Summaries of books on writing, designing and maintaining software, and on building products people can use.",
  },
  "self-improvement": {
    name: "Self-improvement",
    intro:
      "Summaries of books on focus, productivity, purpose and personal effectiveness, with practical ways to apply each idea.",
  },
};

export function isCategory(value: string): value is keyof typeof CATEGORIES {
  return Object.hasOwn(CATEGORIES, value);
}

/** One book with its cover beside the text. */
function entry(book: Parameters<typeof coverSlot>[0], html: string): string {
  return `<section class="entry">
      ${coverSlot(book)}
      <div>
      <h2><a href="/books/${book.slug}">${escapeHtml(book.title)}</a></h2>
      ${html}
      <p><a href="/books/${book.slug}">Read the ${escapeHtml(shortTitle(book.title).replace(/^The /, ""))} summary</a></p>
      </div>
    </section>`;
}

function cards(books: BookListing[]): string {
  return `<div class="cards">
        ${books
          .map(
            (b) =>
              `<a class="card" href="/books/${b.slug}">${coverSlot(b)}<strong>${escapeHtml(b.title)}</strong><span>${escapeHtml(b.author)}</span></a>`
          )
          .join("\n        ")}
      </div>`;
}

function pills(links: { name: string; path: string }[]): string {
  return `<div class="pills">${links
    .map((l) => `<a href="${l.path}">${escapeHtml(l.name)}</a>`)
    .join("")}</div>`;
}

function itemList(books: { slug: string; title: string }[]): string {
  return jsonLdScript({
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: books.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: b.title,
      url: `${SITE_URL}/books/${b.slug}`,
    })),
  });
}

function booksLabel(count: number): string {
  return `${count} ${count === 1 ? "book" : "books"}`;
}

export function renderBooksIndex(books: BookListing[]): string {
  const authors = authorsWithPages(books);
  const groups = VALID_CATEGORIES.map((category) => ({
    category,
    books: books.filter((b) => b.category === category),
  })).filter((g) => g.books.length > 0);

  return renderPage({
    title: "All Book Summaries: Key Ideas & Frameworks",
    description: `Browse ${books.length} free book summaries on business, psychology, technology and self-improvement, with key ideas, frameworks and quotes.`,
    path: "/books",
    crumbs: [HOME, { name: "Books" }],
    theme: "self-improvement",
    heading: "All book summaries",
    intro: `${booksLabel(books.length)}, each broken into key ideas, frameworks, quotes, related books and when to use it. Read them here, or <a href="/guides/book-summaries-mcp-server">connect your AI agent</a> to search them.`,
    body: `<h2>Browse by topic</h2>
      ${pills(TOPICS.map((t) => ({ name: t.name, path: `/topics/${t.slug}` })))}
      ${groups
        .map(
          (g) => `<h2><a href="/categories/${g.category}">${CATEGORIES[g.category].name}</a></h2>
      ${cards(g.books)}`
        )
        .join("\n      ")}
      ${
        authors.length > 0
          ? `<h2>Authors with several books</h2>
      ${pills(authors.map((a) => ({ name: a.name, path: `/authors/${a.slug}` })))}`
          : ""
      }
      ${itemList(groups.flatMap((g) => g.books))}`,
  });
}

export function renderCategoryPage(
  category: keyof typeof CATEGORIES,
  books: BookListing[]
): string {
  const { name, intro } = CATEGORIES[category];
  return renderPage({
    title: `${name} Book Summaries: Key Ideas & Frameworks`,
    description: intro,
    path: `/categories/${category}`,
    crumbs: [HOME, BOOKS, { name }],
    theme: category,
    heading: `${name} book summaries`,
    intro,
    body: `${cards(books)}
      <h2>Other categories</h2>
      ${pills(
        VALID_CATEGORIES.filter((c) => c !== category).map((c) => ({
          name: CATEGORIES[c].name,
          path: `/categories/${c}`,
        }))
      )}
      ${itemList(books)}`,
  });
}

export function renderAuthorPage(author: AuthorEntry): string {
  const titles = author.books.map((b) => shortTitle(b.title)).join(", ");
  return renderPage({
    title: `${author.name} Book Summaries`,
    description: `Summaries of ${booksLabel(author.books.length)} by ${author.name}: ${titles}. Key ideas, frameworks and quotes from each.`,
    path: `/authors/${author.slug}`,
    crumbs: [HOME, BOOKS, { name: author.name }],
    heading: `${author.name} book summaries`,
    intro: `${booksLabel(author.books.length)} in the library, with key ideas, frameworks and quotes from each.`,
    body: `${author.books
        .map((b) => entry(b, b.oneLiner ? `<p>${escapeHtml(b.oneLiner)}</p>` : ""))
        .join("\n      ")}
      ${itemList(author.books)}`,
  });
}

export function renderTopicsIndex(): string {
  return renderPage({
    title: "Frameworks by Topic, From the Best Books",
    description:
      "Find the right framework for the problem in front of you: prioritization, decisions, habits, focus, startups, leadership, software and persuasion.",
    path: "/topics",
    crumbs: [HOME, { name: "Topics" }],
    theme: "technology",
    heading: "Frameworks by topic",
    intro:
      "Start from the problem instead of the book. Each topic compares a few books and lists the frameworks you will find in each one.",
    body: `<div class="topics">
        ${TOPICS.map(
          (t) =>
            `<a href="/topics/${t.slug}"><strong>${escapeHtml(t.name)}</strong><span>${booksLabel(t.books.length)}</span></a>`
        ).join("\n        ")}
      </div>`,
  });
}

/** Names of the frameworks a summary covers, read from its `### ` headings. */
export function frameworkNames(book: Book): string[] {
  return [...book.sections.frameworks.matchAll(/^###[ \t]+(.+)$/gm)]
    .map((m) => m[1].replace(/[*_`]/g, "").trim())
    .filter((name) => !/^glossary/i.test(name))
    .slice(0, 6);
}

/** `books` holds the picks that exist in the catalog, by slug. */
export function renderTopicPage(topic: Topic, books: Map<string, Book>): string {
  const picks = topic.books.flatMap(({ slug, note }) => {
    const book = books.get(slug);
    return book ? [{ book, note }] : [];
  });

  return renderPage({
    title: topic.heading,
    description: topic.description,
    path: `/topics/${topic.slug}`,
    crumbs: [HOME, { name: "Topics", path: "/topics" }, { name: topic.name }],
    theme: "technology",
    heading: topic.heading,
    intro: escapeHtml(topic.intro),
    body: `${picks
        .map(({ book, note }) => {
          const frameworks = frameworkNames(book);
          return entry(
            book.metadata,
            `<p class="byline">by ${escapeHtml(book.metadata.author)}</p>
      <p>${escapeHtml(note)}</p>
      ${
        frameworks.length > 0
          ? `<h3>Frameworks in this summary</h3>
      <ul>${frameworks.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>`
          : ""
      }`
          );
        })
        .join("\n      ")}
      <h2>Other topics</h2>
      ${pills(
        TOPICS.filter((t) => t.slug !== topic.slug).map((t) => ({
          name: t.name,
          path: `/topics/${t.slug}`,
        }))
      )}
      ${itemList(picks.map(({ book }) => book.metadata))}`,
  });
}
