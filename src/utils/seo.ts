import type { BookListing } from "../store/book-store.js";
import type { Lang } from "../i18n/lang.js";
import { UI } from "../i18n/ui.js";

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
 * "Rest") carry the author to disambiguate them, and the first variant that
 * fits is used.
 */
export function bookPageTitle(title: string, author: string, lang: Lang): string {
  return fitTitle(UI[lang].book.titles(title.split(": ")[0], splitAuthors(author)[0] ?? author));
}

/** The first title that search engines show whole. `variants` go from best to shortest. */
export function fitTitle(variants: string[]): string {
  return variants.find((v) => v.length <= MAX_TITLE) ?? variants[variants.length - 1];
}

/** Path of a book's mind map, without the language prefix. */
export function mindMapPath(slug: string): string {
  return `/books/${slug}/mind-map`;
}

export function bookDescription(title: string, author: string, oneLiner: string, lang: Lang): string {
  return truncate(oneLiner || UI[lang].book.description(title, author));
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

/**
 * Authors with more than one book in `lang`. A page for a single book would just
 * duplicate it, and books that only exist in English do not count elsewhere.
 */
export function authorsWithPages(books: BookListing[], lang: Lang): AuthorEntry[] {
  const map = new Map<string, AuthorEntry>();
  for (const book of books) {
    if (book.lang !== lang) continue;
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
