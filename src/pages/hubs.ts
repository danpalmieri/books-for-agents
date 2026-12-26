import type { Book } from "../types.js";
import type { BookListing } from "../store/book-store.js";
import type { Topic } from "./topics.js";
import { TOPICS } from "./topics.js";
import { renderPage } from "./layout.js";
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

function cards(books: BookListing[]): string {
  return `<div class="cards">
        ${books
          .map(
            (b) =>
              `<a class="card" href="/books/${b.slug}"><strong>${escapeHtml(b.title)}</strong><span>${escapeHtml(b.author)}</span></a>`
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
    body: `<h1>All book summaries</h1>
      <p class="intro">${booksLabel(books.length)}, each broken into key ideas, frameworks, quotes, related books and when to use it. Read them here, or <a href="/guides/book-summaries-mcp-server">connect your AI agent</a> to search them.</p>
      <h2>Browse by topic</h2>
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
    body: `<h1>${name} book summaries</h1>
      <p class="intro">${intro}</p>
      ${cards(books)}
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
  const name = escapeHtml(author.name);
  const titles = author.books.map((b) => b.title.split(": ")[0]).join(", ");
  return renderPage({
    title: `${author.name} Book Summaries`,
    description: `Summaries of ${booksLabel(author.books.length)} by ${author.name}: ${titles}. Key ideas, frameworks and quotes from each.`,
    path: `/authors/${author.slug}`,
    crumbs: [HOME, BOOKS, { name: author.name }],
    body: `<h1>${name} book summaries</h1>
      ${author.books
        .map(
          (b) => `<h2><a href="/books/${b.slug}">${escapeHtml(b.title)}</a></h2>
      ${b.oneLiner ? `<p>${escapeHtml(b.oneLiner)}</p>` : ""}
      <p><a href="/books/${b.slug}">Read the ${escapeHtml(b.title.split(": ")[0])} summary</a></p>`
        )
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
    body: `<h1>Frameworks by topic</h1>
      <p class="intro">Start from the problem instead of the book. Each topic compares a few books and lists the frameworks you will find in each one.</p>
      <div class="cards">
        ${TOPICS.map(
          (t) =>
            `<a class="card" href="/topics/${t.slug}"><strong>${escapeHtml(t.name)}</strong><span>${booksLabel(t.books.length)}</span></a>`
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
    body: `<h1>${escapeHtml(topic.heading)}</h1>
      <p class="intro">${escapeHtml(topic.intro)}</p>
      ${picks
        .map(({ book, note }) => {
          const { slug, title, author } = book.metadata;
          const frameworks = frameworkNames(book);
          return `<h2><a href="/books/${slug}">${escapeHtml(title)}</a></h2>
      <p class="byline">by ${escapeHtml(author)}</p>
      <p>${escapeHtml(note)}</p>
      ${
        frameworks.length > 0
          ? `<h3>Frameworks in this summary</h3>
      <ul>${frameworks.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>`
          : ""
      }
      <p><a href="/books/${slug}">Read the ${escapeHtml(title.split(": ")[0])} summary</a></p>`;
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
