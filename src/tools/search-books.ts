import type { BookStore } from "../store/book-store.js";
import type { Book } from "../types.js";
import { isTranslationLang } from "../i18n/lang.js";

export interface SearchBooksInput {
  query: string;
  category?: string;
  limit?: number;
  /** Language of the query and of the results. */
  language?: string;
}

export async function searchBooks(
  store: BookStore,
  input: SearchBooksInput
): Promise<object> {
  const lang = isTranslationLang(input.language) ? input.language : null;
  const query = lang ? await store.toEnglish(input.query, lang) : input.query;
  const results = await store.search(query, input.category, input.limit || 5);
  const translated = lang
    ? await store.getBySlugs(results.map((r) => r.book.metadata.slug), lang)
    : new Map<string, Book>();

  return {
    results: results.map((r) => {
      const book = translated.get(r.book.metadata.slug) ?? r.book;
      return {
        title: book.metadata.title,
        author: book.metadata.author,
        slug: book.metadata.slug,
        category: book.metadata.category,
        language: book.metadata.language,
        oneLiner: book.oneLiner,
        tags: book.metadata.tags,
        relevanceScore: Math.round(r.score * 100) / 100,
      };
    }),
    total: results.length,
  };
}
