import type { Book } from "../types.js";
import type { BacklogEntry } from "../tools/generate-book.js";
import type { Lang, TranslationLang } from "../i18n/lang.js";

export interface SearchResult {
  book: Book;
  score: number;
}

export interface CategoryInfo {
  name: string;
  bookCount: number;
  books: string[];
}

/** What index pages need to list and link a book, without its content. */
export interface BookListing {
  /** Language of the title, one-liner and page: English when there is no translation. */
  lang: Lang;
  slug: string;
  title: string;
  author: string;
  category: string;
  tags: string[];
  oneLiner: string;
  updatedAt: string | null;
  /** Characters in the summary. */
  length: number;
}

/** A translated summary. `book.metadata` keeps the original's author, year, category and ISBN. */
export interface Translation {
  lang: TranslationLang;
  book: Book;
}

export interface BookStore {
  search(query: string, category?: string, limit?: number): Promise<SearchResult[]>;
  getBySlug(slug: string): Promise<Book | undefined>;
  getByTitle(titleSubstring: string): Promise<Book | undefined>;
  getByAuthor(authorSubstring: string): Promise<Book[]>;
  getAllBooks(): Promise<Book[]>;
  getAllSlugs(): Promise<string[]>;
  /** The whole catalog, with titles and one-liners in `lang` where a translation exists. */
  getListings(lang?: Lang): Promise<BookListing[]>;
  /** Books by slug. With a translation language, only the ones translated to it. */
  getBySlugs(slugs: string[], lang?: Lang): Promise<Map<string, Book>>;
  getTranslation(slug: string, lang: TranslationLang): Promise<Book | undefined>;
  /** Which translations exist, with their dates. */
  getTranslationIndex(): Promise<{ slug: string; lang: TranslationLang; updatedAt: string }[]>;
  insertTranslation(translation: Translation): Promise<void>;
  /** The mind map as a nested list, in the format of utils/mind-map.ts. */
  getMindMap(slug: string, lang: Lang): Promise<string | undefined>;
  /** Which mind maps exist, with their dates. */
  getMindMapIndex(): Promise<{ slug: string; lang: Lang; updatedAt: string }[]>;
  insertMindMap(slug: string, lang: Lang, content: string): Promise<void>;
  /** Translate a search query to English, the language of the search index. */
  toEnglish(query: string, from: TranslationLang): Promise<string>;
  getAllTitles(): Promise<{ slug: string; title: string }[]>;
  getCategories(): Promise<CategoryInfo[]>;
  getBacklog(): Promise<BacklogEntry[]>;
  getTemplate(): Promise<string>;
  getExample(): Promise<string>;
  /** Publish a book and its translations together: all are stored or none. */
  insertBook(book: Book, translations: Translation[]): Promise<void>;
  insertBacklogEntry(entry: BacklogEntry): Promise<void>;
  /** Reserve items that are free, expired or already held by `claim`. Returns the ones obtained. */
  claimBacklogItems(items: string[], claim: string, now: number, expiresAt: number): Promise<string[]>;
  /** Reservations that have not expired at `now`. */
  getBacklogClaims(now: number): Promise<{ item: string; expiresAt: number }[]>;
  releaseBacklogItem(item: string): Promise<void>;
  updateBacklogStatus(title: string, status: string, contributor: string): Promise<boolean>;
  getRecentBooksMeta(limit: number): Promise<{ slug: string; title: string; author: string; category: string }[]>;
}
