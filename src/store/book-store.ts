import type { Book } from "../types.js";
import type { BacklogEntry } from "../tools/generate-book.js";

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

export interface BookStore {
  search(query: string, category?: string, limit?: number): Promise<SearchResult[]>;
  getBySlug(slug: string): Promise<Book | undefined>;
  getByTitle(titleSubstring: string): Promise<Book | undefined>;
  getByAuthor(authorSubstring: string): Promise<Book[]>;
  getAllBooks(): Promise<Book[]>;
  getAllSlugs(): Promise<string[]>;
  getListings(): Promise<BookListing[]>;
  getBySlugs(slugs: string[]): Promise<Map<string, Book>>;
  getAllTitles(): Promise<{ slug: string; title: string }[]>;
  getCategories(): Promise<CategoryInfo[]>;
  getBacklog(): Promise<BacklogEntry[]>;
  getTemplate(): Promise<string>;
  getExample(): Promise<string>;
  insertBook(book: Book): Promise<void>;
  insertBacklogEntry(entry: BacklogEntry): Promise<void>;
  updateBacklogStatus(title: string, status: string, contributor: string): Promise<boolean>;
  getRecentBooksMeta(limit: number): Promise<{ slug: string; title: string; author: string; category: string }[]>;
}
