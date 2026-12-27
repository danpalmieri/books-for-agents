import type { Book, BookMetadata } from "../types.js";
import type { BacklogEntry } from "../tools/generate-book.js";
import type { BookStore, BookListing, SearchResult, CategoryInfo, Translation } from "./book-store.js";
import type { Lang, TranslationLang } from "../i18n/lang.js";
import { buildEmbeddingText, fuseScores } from "../utils/embeddings.js";
import { parseBookFromContent } from "../utils/markdown-parser.js";
import type { ScoredItem } from "../utils/embeddings.js";

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  /** Runs the statements in one transaction. */
  batch(statements: D1PreparedStatement[]): Promise<unknown>;
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}

interface D1Result<T> {
  results: T[];
  success: boolean;
}

interface Vectorize {
  query(
    vector: number[],
    options: { topK: number; filter?: Record<string, unknown>; returnMetadata?: boolean }
  ): Promise<{ matches: { id: string; score: number; metadata?: Record<string, unknown> }[] }>;
  upsert(
    vectors: { id: string; values: number[]; metadata?: Record<string, unknown> }[]
  ): Promise<unknown>;
}

interface Ai {
  run(
    model: string,
    input: { text: string[] }
  ): Promise<{ data: number[][] }>;
  run(
    model: string,
    input: { text: string; source_lang: string; target_lang: string }
  ): Promise<{ translated_text?: string }>;
}

interface BookRow {
  slug: string;
  title: string;
  author: string;
  year: number;
  category: string;
  tags: string;
  language: string;
  isbn: string;
  content: string;
  one_liner: string;
  section_ideas: string;
  section_frameworks: string;
  section_quotes: string;
  section_connections: string;
  section_when_to_use: string;
}

/** Columns of a translation, with the rest of the row taken from the original. */
const TRANSLATED_ROW = `b.slug, t.title, b.author, b.year, b.category, t.tags, t.language, b.isbn, t.content,
  t.one_liner, t.section_ideas, t.section_frameworks, t.section_quotes, t.section_connections, t.section_when_to_use`;

const TRANSLATION_MODEL = "@cf/meta/m2m100-1.2b";
const M2M_LANGS: Record<TranslationLang, string> = { pt: "portuguese", es: "spanish" };

interface BacklogRow {
  title: string;
  author: string;
  year: number;
  category: string;
  tags: string;
  isbn: string;
  status: string;
  contributor: string | null;
}

/**
 * Vectorize caps vector ids at 64 bytes, but slugs derive from book titles and
 * can be longer. Fall back to a stable hash and carry the real slug in the
 * vector metadata, so long-titled books stay searchable and their public URLs
 * are free to keep the full slug.
 */
const MAX_VECTOR_ID_BYTES = 64;

function vectorIdFor(slug: string): string {
  if (new TextEncoder().encode(slug).length <= MAX_VECTOR_ID_BYTES) return slug;

  // FNV-1a, 32 bits — deterministic so re-upserts replace rather than duplicate.
  let hash = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${slug.slice(0, 48)}-${hash.toString(16).padStart(8, "0")}`;
}

function parseTags(raw: string): string[] {
  try {
    const tags = JSON.parse(raw);
    return Array.isArray(tags) ? tags : [];
  } catch {
    return [];
  }
}

function rowToBook(row: BookRow): Book {
  const metadata: BookMetadata = {
    title: row.title,
    author: row.author,
    year: row.year,
    category: row.category,
    tags: parseTags(row.tags),
    language: row.language,
    isbn: row.isbn,
    slug: row.slug,
  };

  return {
    metadata,
    content: row.content,
    oneLiner: row.one_liner,
    sections: {
      ideas: row.section_ideas,
      frameworks: row.section_frameworks,
      quotes: row.section_quotes,
      connections: row.section_connections,
      whenToUse: row.section_when_to_use,
    },
  };
}

function sanitizeFtsQuery(query: string): string {
  // Remove FTS5 special characters, split into words, join with OR
  const words = query
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1);
  if (words.length === 0) return "";
  return words.map((w) => `"${w}"`).join(" OR ");
}

export class D1BookStore implements BookStore {
  private db: D1Database;
  private vectorize: Vectorize | null;
  private ai: Ai | null;

  constructor(db: D1Database, vectorize?: Vectorize, ai?: Ai) {
    this.db = db;
    this.vectorize = vectorize ?? null;
    this.ai = ai ?? null;
  }

  async search(query: string, category?: string, limit?: number): Promise<SearchResult[]> {
    const maxResults = limit ?? 5;
    const poolSize = 20;

    const ftsPromise = this.ftsSearch(query, category, poolSize);

    let vectorPromise: Promise<ScoredItem[]>;
    if (this.vectorize && this.ai) {
      vectorPromise = this.vectorSearch(query, category, poolSize);
    } else {
      vectorPromise = Promise.resolve([]);
    }

    const [ftsResults, vectorResults] = await Promise.all([ftsPromise, vectorPromise]);

    // If no Vectorize available, return FTS results directly
    if (vectorResults.length === 0) {
      return ftsResults.slice(0, maxResults);
    }

    // Fuse scores
    const ftsScored = ftsResults.map((r) => ({
      id: r.book.metadata.slug,
      score: r.score,
    }));
    const fused = fuseScores(ftsScored, vectorResults);

    // Resolve books for IDs that came only from vector search
    const ftsMap = new Map(ftsResults.map((r) => [r.book.metadata.slug, r.book]));
    const missingIds = fused
      .filter((f) => !ftsMap.has(f.id))
      .map((f) => f.id)
      .slice(0, maxResults);

    if (missingIds.length > 0) {
      const placeholders = missingIds.map(() => "?").join(",");
      const { results } = await this.db
        .prepare(`SELECT * FROM books WHERE slug IN (${placeholders})`)
        .bind(...missingIds)
        .all<BookRow>();
      for (const row of results) {
        ftsMap.set(row.slug, rowToBook(row));
      }
    }

    return fused
      .slice(0, maxResults)
      .filter((f) => ftsMap.has(f.id))
      .map((f) => ({ book: ftsMap.get(f.id)!, score: f.score }));
  }

  private async ftsSearch(
    query: string,
    category: string | undefined,
    limit: number
  ): Promise<SearchResult[]> {
    const ftsQuery = sanitizeFtsQuery(query);
    if (!ftsQuery) return [];

    let sql: string;
    const params: unknown[] = [ftsQuery];

    if (category) {
      sql = `
        SELECT b.*, bm25(books_fts, 10.0, 1.0, 5.0, 3.0) AS rank
        FROM books_fts
        JOIN books b ON books_fts.rowid = b.rowid
        WHERE books_fts MATCH ?
          AND b.category = ?
        ORDER BY rank
        LIMIT ?
      `;
      params.push(category, limit);
    } else {
      sql = `
        SELECT b.*, bm25(books_fts, 10.0, 1.0, 5.0, 3.0) AS rank
        FROM books_fts
        JOIN books b ON books_fts.rowid = b.rowid
        WHERE books_fts MATCH ?
        ORDER BY rank
        LIMIT ?
      `;
      params.push(limit);
    }

    const { results } = await this.db
      .prepare(sql)
      .bind(...params)
      .all<BookRow & { rank: number }>();

    return results.map((row) => ({
      book: rowToBook(row),
      score: Math.abs(row.rank),
    }));
  }

  private async vectorSearch(
    query: string,
    category: string | undefined,
    limit: number
  ): Promise<ScoredItem[]> {
    if (!this.vectorize || !this.ai) return [];

    const resp = await this.ai.run("@cf/baai/bge-base-en-v1.5", {
      text: [query],
    });

    const queryVector = resp.data[0];
    const filter = category ? { category } : undefined;

    const vectorResults = await this.vectorize.query(queryVector, {
      topK: limit,
      filter,
      returnMetadata: true,
    });

    return vectorResults.matches.map((m) => ({
      // `id` is hashed for long slugs; metadata carries the real one.
      id: (m.metadata?.slug as string | undefined) ?? m.id,
      score: m.score,
    }));
  }

  async reindexVectors(): Promise<{ indexed: number }> {
    if (!this.vectorize || !this.ai) {
      throw new Error("Vectorize/AI bindings not available");
    }

    const { results } = await this.db
      .prepare("SELECT * FROM books")
      .all<BookRow>();
    const books = results.map(rowToBook);

    // Batch of 100 (Workers AI limit)
    for (let i = 0; i < books.length; i += 100) {
      const batch = books.slice(i, i + 100);
      const texts = batch.map(buildEmbeddingText);

      const resp = await this.ai.run("@cf/baai/bge-base-en-v1.5", {
        text: texts,
      });

      const vectors = batch.map((book, idx) => ({
        id: vectorIdFor(book.metadata.slug),
        values: resp.data[idx],
        metadata: {
          slug: book.metadata.slug,
          title: book.metadata.title,
          category: book.metadata.category,
        },
      }));

      await this.vectorize.upsert(vectors);
    }

    return { indexed: books.length };
  }

  /**
   * Re-derive the cached `section_*` and `one_liner` columns from `content`,
   * which is the source of truth. Needed after a parser change.
   */
  async resyncSections(): Promise<{ updated: number }> {
    const { results } = await this.db
      .prepare("SELECT slug, content FROM books")
      .all<{ slug: string; content: string }>();

    let updated = 0;
    for (const row of results) {
      const book = parseBookFromContent(row.content, row.slug);
      await this.db
        .prepare(
          `UPDATE books SET one_liner = ?, section_ideas = ?, section_frameworks = ?,
             section_quotes = ?, section_connections = ?, section_when_to_use = ?
           WHERE slug = ?`
        )
        .bind(
          book.oneLiner,
          book.sections.ideas,
          book.sections.frameworks,
          book.sections.quotes,
          book.sections.connections,
          book.sections.whenToUse,
          row.slug
        )
        .all();
      updated++;
    }

    return { updated };
  }

  async getBySlug(slug: string): Promise<Book | undefined> {
    const row = await this.db
      .prepare("SELECT * FROM books WHERE slug = ?")
      .bind(slug)
      .first<BookRow>();
    return row ? rowToBook(row) : undefined;
  }

  async getByTitle(titleSubstring: string): Promise<Book | undefined> {
    const pattern = `%${titleSubstring.toLowerCase()}%`;
    const row = await this.db
      .prepare(`SELECT * FROM books WHERE LOWER(title) LIKE ?1
           OR slug IN (SELECT slug FROM book_translations WHERE LOWER(title) LIKE ?1)`
      )
      .bind(pattern)
      .first<BookRow>();
    return row ? rowToBook(row) : undefined;
  }

  async getByAuthor(authorSubstring: string): Promise<Book[]> {
    const pattern = `%${authorSubstring.toLowerCase()}%`;
    const { results } = await this.db
      .prepare("SELECT * FROM books WHERE LOWER(author) LIKE ? ORDER BY title")
      .bind(pattern)
      .all<BookRow>();
    return results.map(rowToBook);
  }

  async getAllBooks(): Promise<Book[]> {
    const { results } = await this.db
      .prepare("SELECT * FROM books ORDER BY title")
      .all<BookRow>();
    return results.map(rowToBook);
  }

  async getAllSlugs(): Promise<string[]> {
    const { results } = await this.db
      .prepare("SELECT slug FROM books ORDER BY slug")
      .all<{ slug: string }>();
    return results.map((r) => r.slug);
  }

  async getListings(lang: Lang = "en"): Promise<BookListing[]> {
    const { results } = await this.db
      .prepare(
        "SELECT slug, title, author, category, tags, one_liner, updated_at, length(content) AS length FROM books ORDER BY title"
      )
      .all<Pick<BookRow, "slug" | "title" | "author" | "category" | "tags" | "one_liner"> & {
        updated_at: string | null;
        length: number;
      }>();
    const originals: BookListing[] = results.map((row) => ({
      lang: "en",
      slug: row.slug,
      title: row.title,
      author: row.author,
      category: row.category,
      tags: parseTags(row.tags),
      oneLiner: row.one_liner,
      updatedAt: row.updated_at,
      length: row.length,
    }));
    if (lang === "en") return originals;

    const translated = await this.db
      .prepare(
        "SELECT slug, title, one_liner, updated_at, length(content) AS length FROM book_translations WHERE language = ?"
      )
      .bind(lang)
      .all<{ slug: string; title: string; one_liner: string; updated_at: string; length: number }>();
    const bySlug = new Map(translated.results.map((row) => [row.slug, row]));
    // Tags stay in English: they only pick related books, and must match across the catalog.
    return originals
      .map((book) => {
        const t = bySlug.get(book.slug);
        return t
          ? { ...book, lang, title: t.title, oneLiner: t.one_liner, updatedAt: t.updated_at, length: t.length }
          : book;
      })
      .sort((a, b) => a.title.localeCompare(b.title, lang));
  }

  async getBySlugs(slugs: string[], lang: Lang = "en"): Promise<Map<string, Book>> {
    if (slugs.length === 0) return new Map();
    const marks = slugs.map(() => "?").join(",");
    const query =
      lang === "en"
        ? this.db.prepare(`SELECT * FROM books WHERE slug IN (${marks})`).bind(...slugs)
        : this.db
            .prepare(
              `SELECT ${TRANSLATED_ROW} FROM book_translations t JOIN books b ON b.slug = t.slug
               WHERE t.language = ? AND b.slug IN (${marks})`
            )
            .bind(lang, ...slugs);
    const { results } = await query.all<BookRow>();
    return new Map(results.map((row) => [row.slug, rowToBook(row)]));
  }

  async getTranslation(slug: string, lang: TranslationLang): Promise<Book | undefined> {
    return (await this.getBySlugs([slug], lang)).get(slug);
  }

  async getTranslationIndex(): Promise<{ slug: string; lang: TranslationLang; updatedAt: string }[]> {
    const { results } = await this.db
      .prepare("SELECT slug, language AS lang, updated_at AS updatedAt FROM book_translations ORDER BY slug, language")
      .all<{ slug: string; lang: TranslationLang; updatedAt: string }>();
    return results;
  }

  async insertTranslation(translation: Translation): Promise<void> {
    await this.translationInsert(translation).all();
  }

  private translationInsert({ lang, book }: Translation): D1PreparedStatement {
    return this.db
      .prepare(
        `INSERT INTO book_translations (slug, language, title, tags, content, one_liner, section_ideas, section_frameworks, section_quotes, section_connections, section_when_to_use)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        book.metadata.slug,
        lang,
        book.metadata.title,
        JSON.stringify(book.metadata.tags),
        book.content,
        book.oneLiner,
        book.sections.ideas,
        book.sections.frameworks,
        book.sections.quotes,
        book.sections.connections,
        book.sections.whenToUse
      );
  }

  async getMindMap(slug: string, lang: Lang): Promise<string | undefined> {
    const row = await this.db
      .prepare("SELECT content FROM mind_maps WHERE slug = ? AND language = ?")
      .bind(slug, lang)
      .first<{ content: string }>();
    return row?.content;
  }

  async getMindMapIndex(): Promise<{ slug: string; lang: Lang; updatedAt: string }[]> {
    const { results } = await this.db
      .prepare("SELECT slug, language AS lang, updated_at AS updatedAt FROM mind_maps ORDER BY slug, language")
      .all<{ slug: string; lang: Lang; updatedAt: string }>();
    return results;
  }

  async insertMindMap(slug: string, lang: Lang, content: string): Promise<void> {
    await this.db
      .prepare("INSERT INTO mind_maps (slug, language, content) VALUES (?, ?, ?)")
      .bind(slug, lang, content)
      .all();
  }

  async toEnglish(query: string, from: TranslationLang): Promise<string> {
    if (!this.ai) return query;
    try {
      const { translated_text } = await this.ai.run(TRANSLATION_MODEL, {
        text: query,
        source_lang: M2M_LANGS[from],
        target_lang: "english",
      });
      // The model reports bad input as text starting with "ERROR".
      return translated_text && !translated_text.startsWith("ERROR") ? translated_text : query;
    } catch {
      return query; // A worse search is better than none.
    }
  }

  async getAllTitles(): Promise<{ slug: string; title: string }[]> {
    const { results } = await this.db
      .prepare("SELECT slug, title FROM books ORDER BY title")
      .all<{ slug: string; title: string }>();
    return results;
  }

  async getCategories(): Promise<CategoryInfo[]> {
    const { results } = await this.db
      .prepare("SELECT category, title FROM books ORDER BY category, title")
      .all<{ category: string; title: string }>();

    const map = new Map<string, string[]>();
    for (const row of results) {
      const list = map.get(row.category) || [];
      list.push(row.title);
      map.set(row.category, list);
    }

    return Array.from(map.entries()).map(([name, books]) => ({
      name,
      bookCount: books.length,
      books,
    }));
  }

  async getBacklog(): Promise<BacklogEntry[]> {
    const { results } = await this.db
      .prepare("SELECT * FROM backlog ORDER BY rowid")
      .all<BacklogRow>();

    return results.map((row) => {
      let tags: string[];
      try {
        tags = JSON.parse(row.tags);
      } catch {
        tags = [];
      }
      return {
        title: row.title,
        author: row.author,
        year: row.year,
        category: row.category,
        tags,
        isbn: row.isbn,
        status: row.status as BacklogEntry["status"],
        contributor: row.contributor,
      };
    });
  }

  async getTemplate(): Promise<string> {
    const row = await this.db
      .prepare("SELECT content FROM generation_assets WHERE name = ?")
      .bind("template")
      .first<{ content: string }>();
    return row?.content ?? "";
  }

  async getExample(): Promise<string> {
    const row = await this.db
      .prepare("SELECT content FROM generation_assets WHERE name = ?")
      .bind("example")
      .first<{ content: string }>();
    return row?.content ?? "";
  }

  async insertBook(book: Book, translations: Translation[]): Promise<void> {
    const original = this.db
      .prepare(
        `INSERT INTO books (slug, title, author, year, category, tags, language, isbn, content, one_liner, section_ideas, section_frameworks, section_quotes, section_connections, section_when_to_use, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        book.metadata.slug,
        book.metadata.title,
        book.metadata.author,
        book.metadata.year,
        book.metadata.category,
        JSON.stringify(book.metadata.tags),
        book.metadata.language,
        book.metadata.isbn,
        book.content,
        book.oneLiner,
        book.sections.ideas,
        book.sections.frameworks,
        book.sections.quotes,
        book.sections.connections,
        book.sections.whenToUse,
        new Date().toISOString().slice(0, 10)
      );
    await this.db.batch([original, ...translations.map((t) => this.translationInsert(t))]);

    // Generate embedding and upsert to Vectorize
    if (this.vectorize && this.ai) {
      const text = buildEmbeddingText(book);
      const resp = await this.ai.run("@cf/baai/bge-base-en-v1.5", {
        text: [text],
      });
      await this.vectorize.upsert([
        {
          id: vectorIdFor(book.metadata.slug),
          values: resp.data[0],
          metadata: {
            slug: book.metadata.slug,
            title: book.metadata.title,
            category: book.metadata.category,
          },
        },
      ]);
    }
  }

  async insertBacklogEntry(entry: BacklogEntry): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO backlog (title, author, year, category, tags, isbn, status, contributor)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        entry.title,
        entry.author,
        entry.year,
        entry.category,
        JSON.stringify(entry.tags),
        entry.isbn,
        entry.status,
        entry.contributor
      )
      .all();
  }

  async updateBacklogStatus(title: string, status: string, contributor: string): Promise<boolean> {
    const result = await this.db
      .prepare("UPDATE backlog SET status = ?, contributor = ? WHERE title = ?")
      .bind(status, contributor, title)
      .all();
    return result.success;
  }

  async claimBacklogItems(items: string[], claim: string, now: number, expiresAt: number): Promise<string[]> {
    if (items.length === 0) return [];
    // One statement per item, so the database decides which of two agents gets it.
    const results = await this.db.batch(
      items.map((item) =>
        this.db
          .prepare(
            `INSERT INTO backlog_claims (item, claim, expires_at) VALUES (?1, ?2, ?3)
             ON CONFLICT(item) DO UPDATE SET claim = excluded.claim, expires_at = excluded.expires_at
             WHERE backlog_claims.expires_at <= ?4 OR backlog_claims.claim = excluded.claim
             RETURNING item`
          )
          .bind(item, claim, expiresAt, now)
      )
    );
    return (results as { results: { item: string }[] }[]).flatMap((r) => r.results.map((row) => row.item));
  }

  async getBacklogClaims(now: number): Promise<{ item: string; expiresAt: number }[]> {
    const { results } = await this.db
      .prepare("SELECT item, expires_at AS expiresAt FROM backlog_claims WHERE expires_at > ?")
      .bind(now)
      .all<{ item: string; expiresAt: number }>();
    return results;
  }

  async releaseBacklogItem(item: string): Promise<void> {
    await this.db.prepare("DELETE FROM backlog_claims WHERE item = ?").bind(item).all();
  }

  async getRecentBooksMeta(limit: number): Promise<{ slug: string; title: string; author: string; category: string }[]> {
    const { results } = await this.db
      .prepare("SELECT slug, title, author, category FROM books ORDER BY rowid DESC LIMIT ?")
      .bind(limit)
      .all<{ slug: string; title: string; author: string; category: string }>();
    return results;
  }
}
