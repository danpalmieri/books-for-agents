import type { BookListing } from "../store/book-store.js";

/** Canonical origin. Never derived from the request, which may be http:// or *.workers.dev. */
export const SITE_URL = "https://booksforagents.com";

const MAX_TITLE = 60;
const MAX_DESCRIPTION = 155;

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** JSON-LD script tag. `<` is escaped so book data cannot close the script element. */
export function jsonLdScript(data: unknown): string {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Cut at a word boundary so search engines don't cut mid-word for us. */
export function truncate(text: string, max = MAX_DESCRIPTION): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : cut.length).replace(/[\s,;:.—–-]+$/, "")}…`;
}

/**
 * Search title for a book page. Subtitles are dropped, one-word titles ("Flow",
 * "Rest") carry the author to disambiguate them, and the longest variant that
 * fits is used.
 */
export function bookPageTitle(title: string, author: string): string {
  const short = title.split(": ")[0];
  const firstAuthor = splitAuthors(author)[0] ?? author;
  const byAuthor = [
    `${short} by ${firstAuthor}: Summary & Key Ideas`,
    `${short} by ${firstAuthor}: Summary`,
  ];
  const byTopic = [
    `${short} Summary: Key Ideas & Frameworks`,
    `${short} Summary & Key Ideas`,
    `${short} Summary`,
  ];
  const variants = short.includes(" ") ? byTopic : [...byAuthor, ...byTopic];
  return variants.find((v) => v.length <= MAX_TITLE) ?? `${short} Summary`;
}

export function bookDescription(title: string, author: string, oneLiner: string): string {
  return truncate(
    oneLiner ||
      `Summary of ${title} by ${author}: key ideas, frameworks, notable quotes and when to apply them.`
  );
}

/** Split "A, B" into people, leaving commas inside parentheses alone. */
export function splitAuthors(author: string): string[] {
  return author
    .split(/,\s*(?![^(]*\))/)
    .map((a) => a.trim())
    .filter(Boolean);
}

export interface AuthorEntry {
  name: string;
  slug: string;
  books: BookListing[];
}

/** Authors with more than one book. A page for a single book would just duplicate it. */
export function authorsWithPages(books: BookListing[]): AuthorEntry[] {
  const map = new Map<string, AuthorEntry>();
  for (const book of books) {
    for (const name of splitAuthors(book.author)) {
      const slug = slugify(name);
      if (!slug) continue;
      const entry = map.get(slug) ?? { name, slug, books: [] };
      entry.books.push(book);
      map.set(slug, entry);
    }
  }
  return [...map.values()]
    .filter((a) => a.books.length > 1)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Related books: closest by shared tags, plus the next book in the same
 * category. That last one forms a cycle, so every book is linked from at least
 * one other as long as its category has two.
 */
export function relatedBooks(slug: string, books: BookListing[], byTags = 5): BookListing[] {
  const current = books.find((b) => b.slug === slug);
  if (!current) return [];

  const tags = new Set(current.tags);
  const related = books
    .filter((b) => b.slug !== slug)
    .map((book) => ({ book, shared: book.tags.filter((t) => tags.has(t)).length }))
    .filter((r) => r.shared > 0)
    .sort((a, b) => b.shared - a.shared || a.book.title.localeCompare(b.book.title))
    .slice(0, byTags)
    .map((r) => r.book);

  const peers = books.filter((b) => b.category === current.category);
  const next = peers[(peers.indexOf(current) + 1) % peers.length];
  if (next !== current && !related.includes(next)) related.push(next);
  return related;
}
