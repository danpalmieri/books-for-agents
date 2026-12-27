/**
 * Books for Agents — Cloudflare Worker
 * Remote MCP Server over Streamable HTTP (JSON-RPC 2.0)
 */

import type { BookStore } from "./store/book-store.js";
import { D1BookStore } from "./store/d1-store.js";
import { searchBooks } from "./tools/search-books.js";
import { getBook, getBookSection } from "./tools/get-book.js";
import { listCategories } from "./tools/list-categories.js";
import { generateBook, listBacklog } from "./tools/generate-book.js";
import { submitBook } from "./tools/submit-book.js";
import { suggestBook } from "./tools/suggest-book.js";
import { listTranslationBacklog, submitTranslation, translateBook } from "./tools/translations.js";
import { generateMindMap, getMindMap, submitMindMap } from "./tools/mind-maps.js";
import { listBooksByAuthor } from "./tools/list-books-by-author.js";
import { renderHome } from "./pages/home.js";
import { renderBookPage } from "./pages/book-detail.js";
import { renderMindMapPage } from "./pages/mind-map.js";
import { renderSitemap } from "./pages/sitemap.js";
import {
  isCategory,
  renderAuthorPage,
  renderBooksIndex,
  renderCategoryPage,
  renderTopicPage,
  renderTopicsIndex,
} from "./pages/hubs.js";
import { LANGS, localePath, splitLocale } from "./i18n/lang.js";
import type { Lang } from "./i18n/lang.js";
import { topicsIn } from "./i18n/topics.js";
import { VALID_CATEGORIES } from "./utils/validation.js";
import { MCP_GUIDE_PATH, renderMcpGuide } from "./pages/mcp-guide.js";
import { SITE_URL, authorsWithPages, mindMapPath } from "./utils/seo.js";
import { parseMindMap } from "./utils/mind-map.js";
import { renderNotFoundPage } from "./pages/not-found.js";

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface Env {
  DB: D1Database;
  VECTORIZE: Vectorize;
  AI: Ai;
  ADMIN_TOKEN?: string;
  // Absent in local dev — rate limiting is then a no-op.
  SUBMIT_LIMITER?: RateLimiter;
  SUGGEST_LIMITER?: RateLimiter;
}

/** Per-IP budget for the write tools, keyed by tool name. */
const WRITE_TOOL_LIMITS: Record<string, { binding: "SUBMIT_LIMITER" | "SUGGEST_LIMITER"; window: string }> = {
  submit_book: { binding: "SUBMIT_LIMITER", window: "3 per minute" },
  submit_translation: { binding: "SUGGEST_LIMITER", window: "10 per minute" },
  submit_mind_map: { binding: "SUGGEST_LIMITER", window: "10 per minute" },
  // These reserve backlog items.
  generate_book: { binding: "SUGGEST_LIMITER", window: "10 per minute" },
  translate_book: { binding: "SUGGEST_LIMITER", window: "10 per minute" },
  generate_mind_map: { binding: "SUGGEST_LIMITER", window: "10 per minute" },
  suggest_book: { binding: "SUGGEST_LIMITER", window: "10 per minute" },
};

async function checkWriteRateLimit(
  toolName: string,
  env: Env,
  clientId: string
): Promise<string | null> {
  const rule = WRITE_TOOL_LIMITS[toolName];
  if (!rule) return null;

  const limiter = env[rule.binding];
  if (!limiter) return null;

  const { success } = await limiter.limit({ key: `${toolName}:${clientId}` });
  if (success) return null;

  return `Rate limit exceeded for ${toolName} (${rule.window}). Wait a minute before calling it again.`;
}

// --- CORS ---

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Session-Id",
};

function corsResponse(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function html(body: string, status = 200, cacheSeconds = 300, sCacheSeconds = 3600): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": `public, max-age=${cacheSeconds}, s-maxage=${sCacheSeconds}`,
    },
  });
}

function xml(body: string, cacheSeconds = 3600, sCacheSeconds = 86400): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": `public, max-age=${cacheSeconds}, s-maxage=${sCacheSeconds}`,
    },
  });
}

// --- MCP Tool Definitions ---

const TOOLS = [
  {
    name: "search_books",
    description:
      "Search for books by topic, keyword, or theme. Returns relevant book summaries with relevance scores.",
    inputSchema: {
      type: "object" as const,
      properties: {
        query: { type: "string", description: "Search query (topic, keyword, or question)" },
        category: {
          type: "string",
          description: "Filter by category (business, psychology, technology, self-improvement)",
        },
        limit: { type: "number", description: "Max number of results (default: 5)" },
        language: {
          type: "string",
          enum: ["en", "pt", "es"],
          description: "Language of the query and the results (default: en). Books without a translation come back in English.",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_book",
    description: "Get the full structured summary of a specific book by slug or title.",
    inputSchema: {
      type: "object" as const,
      properties: {
        slug: { type: "string", description: "Book slug (filename without .md)" },
        title: { type: "string", description: "Book title (partial match supported)" },
        language: {
          type: "string",
          enum: ["en", "pt", "es"],
          description: "Language of the summary (default: en). Falls back to English when there is no translation.",
        },
      },
    },
  },
  {
    name: "get_book_section",
    description:
      "Get a specific section of a book summary to save tokens. Sections: ideas, frameworks, quotes, connections, when-to-use.",
    inputSchema: {
      type: "object" as const,
      properties: {
        slug: { type: "string", description: "Book slug (filename without .md)" },
        section: {
          type: "string",
          enum: ["ideas", "frameworks", "quotes", "connections", "when-to-use"],
          description: "Section to retrieve",
        },
        language: {
          type: "string",
          enum: ["en", "pt", "es"],
          description: "Language of the section (default: en). Falls back to English when there is no translation.",
        },
      },
      required: ["slug", "section"],
    },
  },
  {
    name: "list_books_by_author",
    description:
      "List all books by a specific author. Supports partial name matching (e.g. 'Clear' matches 'James Clear').",
    inputSchema: {
      type: "object" as const,
      properties: {
        author: { type: "string", description: "Author name or partial name to search for" },
      },
      required: ["author"],
    },
  },
  {
    name: "list_categories",
    description: "List all available book categories with book counts.",
    inputSchema: { type: "object" as const, properties: {} },
  },
  {
    name: "list_backlog",
    description:
      "List all books in the generation backlog with their status (pending, in-progress, done, skipped). In-progress books are reserved by an agent. Shows which books are available for contributors to generate.",
    inputSchema: { type: "object" as const, properties: {} },
  },
  {
    name: "generate_book",
    description:
      "Get the full context (template, example, metadata, instructions) to generate a book summary in English, Portuguese and Spanish. The agent generates the content using its own tokens, then calls submit_book to submit it. The book is reserved for an hour, so no other agent gets it. Rate limited to 10 per minute.",
    inputSchema: {
      type: "object" as const,
      properties: {
        title: {
          type: "string",
          description: "Book title from the backlog (omit to pick the next free book)",
        },
        claim: {
          type: "string",
          description: "The claim from an earlier call, to get an item you already reserved again or renew it",
        },
      },
    },
  },
  {
    name: "submit_book",
    description:
      "Publish a generated book summary directly to the knowledge base, in English, Portuguese and Spanish at once. Call this after generating content with generate_book. Submissions are validated: the slug must be lowercase-hyphenated, the frontmatter complete with a supported category, year and tags, any ISBN valid, all five sections present and substantive, a \"**Practical application:**\" in every key idea, a one-sentence summary, and every [[slug]] cross-reference must already exist. Each translation must keep the structure of the English original. Rate limited to 3 per minute.",
    inputSchema: {
      type: "object" as const,
      properties: {
        slug: { type: "string", description: "Book slug (e.g. the-power-of-habit)" },
        title: { type: "string", description: "Book title" },
        author: { type: "string", description: "Book author" },
        category: {
          type: "string",
          description: "Book category (business, psychology, technology, self-improvement)",
        },
        content: {
          type: "string",
          description: "The full generated markdown content in English (starting with --- frontmatter)",
        },
        translations: {
          type: "object",
          properties: {
            pt: { type: "string", description: "The full markdown in Brazilian Portuguese" },
            es: { type: "string", description: "The full markdown in Latin American Spanish" },
          },
          required: ["pt", "es"],
          description: "The same summary in the other languages, following the rules from generate_book",
        },
      },
      required: ["slug", "title", "author", "category", "content", "translations"],
    },
  },
  {
    name: "list_translation_backlog",
    description:
      "List the published books that still have no Portuguese (pt) or Spanish (es) version, most wanted first. Languages an agent has reserved are under inProgress.",
    inputSchema: {
      type: "object" as const,
      properties: {
        language: { type: "string", enum: ["pt", "es"], description: "Only this language (default: both)" },
      },
    },
  },
  {
    name: "translate_book",
    description:
      "Get a published summary and the rules to translate it to Portuguese and Spanish. The agent translates it with its own tokens, then calls submit_translation once per language. The book is reserved for an hour, so no other agent gets it. Rate limited to 10 per minute.",
    inputSchema: {
      type: "object" as const,
      properties: {
        slug: { type: "string", description: "Book slug (omit to pick the next free one in the translation backlog)" },
        language: {
          type: "string",
          enum: ["pt", "es"],
          description: "Only this language (default: every language the book is missing)",
        },
        claim: {
          type: "string",
          description: "The claim from an earlier call, to get an item you already reserved again or renew it",
        },
      },
    },
  },
  {
    name: "submit_translation",
    description:
      "Publish the translation of an existing summary. Call this after translate_book. The translation is checked against the English original: same headings, [[slug]] references and practical applications, similar length, right language. An existing translation is not replaced. Rate limited to 10 per minute.",
    inputSchema: {
      type: "object" as const,
      properties: {
        slug: { type: "string", description: "Slug of the published book" },
        language: { type: "string", enum: ["pt", "es"], description: "Language of the translation" },
        content: {
          type: "string",
          description: "The full translated markdown (starting with --- frontmatter holding title and tags)",
        },
      },
      required: ["slug", "language", "content"],
    },
  },
  {
    name: "get_mind_map",
    description:
      "Read the mind map of a book: its ideas as a short nested list, much smaller than the full summary. Also returns the link to the interactive map, to share with people.",
    inputSchema: {
      type: "object" as const,
      properties: {
        slug: { type: "string", description: "Book slug" },
        title: { type: "string", description: "Book title (partial match supported)" },
        language: {
          type: "string",
          enum: ["en", "pt", "es"],
          description: "Language of the map (default: en). Falls back to English when there is no map in it.",
        },
      },
    },
  },
  {
    name: "generate_mind_map",
    description:
      "Get a published summary and the rules to turn it into a mind map, in every language the book is published in. The agent writes the map with its own tokens, then calls submit_mind_map once per language. The book is reserved for an hour, so no other agent gets it. Rate limited to 10 per minute.",
    inputSchema: {
      type: "object" as const,
      properties: {
        slug: { type: "string", description: "Book slug (omit to pick the next free book without a map)" },
        claim: {
          type: "string",
          description: "The claim from an earlier call, to get an item you already reserved again or renew it",
        },
      },
    },
  },
  {
    name: "submit_mind_map",
    description:
      "Publish the mind map of an existing book. Call this after generate_mind_map. English goes first; the other languages must keep the same items. The map is checked for size, language and fidelity to the summary. An existing map is not replaced. Returns the link to the interactive map. Rate limited to 10 per minute.",
    inputSchema: {
      type: "object" as const,
      properties: {
        slug: { type: "string", description: "Slug of the published book" },
        language: { type: "string", enum: ["en", "pt", "es"], description: "Language of the map (default: en)" },
        content: {
          type: "string",
          description: 'The map as a nested Markdown list, two spaces per level: "- Label: optional note"',
        },
      },
      required: ["slug", "content"],
    },
  },
  {
    name: "suggest_book",
    description:
      "Suggest a new book to add to the generation backlog. Inserts directly into the backlog. Must be a real, published book: title, author and category are validated, and duplicates against published books and existing backlog entries are rejected. Rate limited to 10 per minute.",
    inputSchema: {
      type: "object" as const,
      properties: {
        title: { type: "string", description: "Book title" },
        author: { type: "string", description: "Book author" },
        category: {
          type: "string",
          enum: ["business", "psychology", "technology", "self-improvement"],
          description: "Book category",
        },
        year: { type: "number", description: "Publication year" },
        tags: {
          type: "array",
          items: { type: "string" },
          description: "Relevant tags",
        },
        isbn: { type: "string", description: "ISBN" },
        reason: { type: "string", description: "Why this book should be added" },
      },
      required: ["title", "author", "category"],
    },
  },
];

// --- MCP Resource Definitions ---

async function buildResourcesList(store: BookStore) {
  const allBooks = await store.getAllBooks();
  const resources = [
    {
      uri: "books://catalog",
      name: "catalog",
      description: "Complete catalog with metadata for all books",
      mimeType: "application/json",
    },
  ];
  for (const book of allBooks) {
    resources.push({
      uri: `books://${book.metadata.slug}`,
      name: book.metadata.slug,
      description: `Full summary: ${book.metadata.title} by ${book.metadata.author}`,
      mimeType: "text/markdown",
    });
  }
  return resources;
}

async function readResource(store: BookStore, uri: string) {
  if (uri === "books://catalog") {
    const allBooks = await store.getAllBooks();
    const catalog = allBooks.map((b) => ({ ...b.metadata, oneLiner: b.oneLiner }));
    return { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(catalog, null, 2) }] };
  }

  const slug = uri.replace("books://", "");
  const book = await store.getBySlug(slug);
  if (!book) return { contents: [], error: "Resource not found" };

  return { contents: [{ uri, mimeType: "text/markdown", text: book.content }] };
}

// --- Tool Execution ---

async function callTool(name: string, args: Record<string, unknown>, store: BookStore) {
  switch (name) {
    case "search_books":
      return searchBooks(store, args as { query: string; category?: string; limit?: number; language?: string });
    case "get_book":
      return getBook(store, args as { slug?: string; title?: string; language?: string });
    case "get_book_section":
      return getBookSection(store, args as { slug: string; section: "ideas" | "frameworks" | "quotes" | "connections" | "when-to-use"; language?: string });
    case "list_books_by_author":
      return listBooksByAuthor(store, args as { author: string });
    case "list_categories":
      return listCategories(store);
    case "list_backlog":
      return listBacklog(store);
    case "generate_book":
      return generateBook(store, args as { title?: string; claim?: string });
    case "submit_book":
      return submitBook(
        args as {
          slug: string;
          title: string;
          author: string;
          category: string;
          content: string;
          translations: { pt: string; es: string };
        },
        store
      );
    case "list_translation_backlog":
      return listTranslationBacklog(store, args as { language?: string });
    case "translate_book":
      return translateBook(store, args as { slug?: string; language?: string; claim?: string });
    case "submit_translation":
      return submitTranslation(store, args as { slug: string; language: string; content: string });
    case "get_mind_map":
      return getMindMap(store, args as { slug?: string; title?: string; language?: string });
    case "generate_mind_map":
      return generateMindMap(store, args as { slug?: string; claim?: string });
    case "submit_mind_map":
      return submitMindMap(store, args as { slug: string; language?: string; content: string });
    case "suggest_book":
      return suggestBook(
        args as { title: string; author: string; category: string; year?: number; tags?: string[]; isbn?: string; reason?: string },
        store
      );
    default:
      return null;
  }
}

// --- JSON-RPC Handler ---

interface JsonRpcRequest {
  jsonrpc: string;
  id?: string | number;
  method: string;
  params?: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

async function handleMessage(
  msg: JsonRpcRequest,
  store: BookStore,
  env: Env,
  clientId: string
): Promise<JsonRpcResponse | null> {
  // Notifications (no id) don't get responses
  if (msg.id === undefined || msg.id === null) return null;

  const respond = (result: unknown): JsonRpcResponse => ({
    jsonrpc: "2.0",
    id: msg.id!,
    result,
  });

  const error = (code: number, message: string): JsonRpcResponse => ({
    jsonrpc: "2.0",
    id: msg.id!,
    error: { code, message },
  });

  switch (msg.method) {
    case "initialize":
      return respond({
        protocolVersion: "2024-11-05",
        capabilities: {
          tools: { listChanged: false },
          resources: { listChanged: false },
        },
        serverInfo: { name: "books-for-agents", version: "1.0.0" },
      });

    case "ping":
      return respond({});

    case "tools/list":
      return respond({ tools: TOOLS });

    case "tools/call": {
      const toolName = msg.params?.name as string;
      const toolArgs = (msg.params?.arguments ?? {}) as Record<string, unknown>;

      const limited = await checkWriteRateLimit(toolName, env, clientId);
      if (limited) {
        return respond({
          content: [{ type: "text", text: JSON.stringify({ error: limited }, null, 2) }],
          isError: true,
        });
      }

      const result = await callTool(toolName, toolArgs, store);
      if (result === null) {
        return error(-32602, `Unknown tool: ${toolName}`);
      }
      return respond({
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      });
    }

    case "resources/list":
      return respond({ resources: await buildResourcesList(store) });

    case "resources/read": {
      const uri = msg.params?.uri as string;
      if (!uri) return error(-32602, "Missing uri parameter");
      return respond(await readResource(store, uri));
    }

    default:
      return error(-32601, `Method not found: ${msg.method}`);
  }
}

// --- Site pages ---

/** Render the HTML page at `pathname`, or null when it isn't a site page. */
async function renderSitePage(pathname: string, store: BookStore): Promise<Response | null> {
  const { lang, path } = splitLocale(pathname);
  if (path === "/") return html(renderHome(await store.getListings(lang), lang));
  if (path === "/books") return html(renderBooksIndex(await store.getListings(lang), lang));
  if (path === "/topics") return html(renderTopicsIndex(lang));
  if (path === MCP_GUIDE_PATH) {
    return html(renderMcpGuide((await store.getAllSlugs()).length, lang));
  }

  const mapped = path.match(/^\/books\/([a-z0-9-]+)\/mind-map$/);
  if (mapped) return renderMindMap(mapped[1], lang, store);

  const match = path.match(/^\/(books|categories|authors|topics)\/([a-z0-9-]+)$/);
  if (!match) return lang === "en" ? null : html(renderNotFoundPage(lang), 404);
  const [, section, slug] = match;

  switch (section) {
    case "books": {
      const [original, translations, mindMap] = await Promise.all([
        store.getBySlug(slug),
        store.getTranslationIndex(),
        store.getMindMap(slug, lang),
      ]);
      if (!original) break;
      const langs = LANGS.filter(
        (l) => l === "en" || translations.some((t) => t.slug === slug && t.lang === l)
      );
      // Not translated yet: temporary, because a translation can arrive any day.
      if (!langs.includes(lang)) {
        return new Response(null, {
          status: 302,
          headers: { Location: `${SITE_URL}/books/${slug}`, "Cache-Control": "public, max-age=300" },
        });
      }
      const [book, listings] = await Promise.all([
        lang === "en" ? original : store.getTranslation(slug, lang),
        store.getListings(lang),
      ]);
      if (book) return html(renderBookPage(book, listings, lang, langs, original.metadata.title, mindMap !== undefined));
      break;
    }
    case "categories": {
      if (!isCategory(slug)) break;
      const books = (await store.getListings(lang)).filter((b) => b.category === slug);
      return html(renderCategoryPage(slug, books, lang));
    }
    case "authors": {
      const byLang = await Promise.all(
        LANGS.map(async (l) => ({
          lang: l,
          author: authorsWithPages(await store.getListings(l), l).find((a) => a.slug === slug),
        }))
      );
      const langs = byLang.filter((p) => p.author).map((p) => p.lang);
      const author = byLang.find((p) => p.lang === lang)?.author;
      if (author) return html(renderAuthorPage(author, lang, langs));
      break;
    }
    case "topics": {
      const topic = topicsIn(lang).find((t) => t.slug === slug);
      if (topic) {
        const [listings, books] = await Promise.all([
          store.getListings(lang),
          store.getBySlugs(topic.books.map((b) => b.slug), lang),
        ]);
        return html(renderTopicPage(topic, listings, books, lang));
      }
      break;
    }
  }
  return html(renderNotFoundPage(lang), 404);
}

async function renderMindMap(slug: string, lang: Lang, store: BookStore): Promise<Response> {
  const langs = (await store.getMindMapIndex()).filter((m) => m.slug === slug).map((m) => m.lang);
  if (!langs.includes(lang)) {
    if (langs.length === 0) return html(renderNotFoundPage(lang), 404);
    // Same as a book that is not translated yet.
    return new Response(null, {
      status: 302,
      headers: { Location: `${SITE_URL}${mindMapPath(slug)}`, "Cache-Control": "public, max-age=300" },
    });
  }
  const [book, content] = await Promise.all([
    lang === "en" ? store.getBySlug(slug) : store.getTranslation(slug, lang),
    store.getMindMap(slug, lang),
  ]);
  if (!book || !content) return html(renderNotFoundPage(lang), 404);
  return html(renderMindMapPage(book, parseMindMap(content).branches, lang, LANGS.filter((l) => langs.includes(l))));
}

async function buildSitemap(store: BookStore): Promise<string> {
  const mindMaps = await store.getMindMapIndex();
  const pagesIn = async (lang: Lang) => {
    const listings = await store.getListings(lang);
    return [
      { path: "/" },
      { path: "/books" },
      { path: "/topics" },
      { path: MCP_GUIDE_PATH },
      ...VALID_CATEGORIES.map((c) => ({ path: `/categories/${c}` })),
      ...topicsIn(lang).map((t) => ({ path: `/topics/${t.slug}` })),
      ...authorsWithPages(listings, lang).map((a) => ({ path: `/authors/${a.slug}` })),
      ...listings
        .filter((b) => b.lang === lang)
        .map((b) => ({ path: `/books/${b.slug}`, lastmod: b.updatedAt })),
      ...mindMaps
        .filter((m) => m.lang === lang)
        .map((m) => ({ path: mindMapPath(m.slug), lastmod: m.updatedAt })),
    ].map((page) => ({ ...page, path: localePath(lang, page.path) }));
  };
  return renderSitemap((await Promise.all(LANGS.map(pagesIn))).flat(), SITE_URL);
}

// --- Fetch Handler ---

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // CORS preflight
    if (request.method === "OPTIONS") {
      return corsResponse();
    }

    const store = new D1BookStore(env.DB, env.VECTORIZE, env.AI);

    const url = new URL(request.url);
    const isRead = request.method === "GET" || request.method === "HEAD";

    // Pages live on https only. /mcp is left alone so existing clients keep working.
    if (
      isRead &&
      url.protocol === "http:" &&
      url.origin === SITE_URL.replace("https:", "http:") &&
      url.pathname !== "/mcp"
    ) {
      return Response.redirect(`${SITE_URL}${url.pathname}${url.search}`, 301);
    }

    // Admin: reindex Vectorize embeddings
    if (request.method === "POST" && url.pathname === "/_admin/reindex") {
      const auth = request.headers.get("Authorization");
      if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) {
        return json({ error: "Unauthorized" }, 401);
      }
      try {
        return json(await store.reindexVectors());
      } catch (err) {
        // Without this the caller only sees an opaque 500.
        return json({ error: "Reindex failed", detail: String(err) }, 500);
      }
    }

    // Admin: rebuild the cached section columns from `content`
    if (request.method === "POST" && url.pathname === "/_admin/resync-sections") {
      const auth = request.headers.get("Authorization");
      if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) {
        return json({ error: "Unauthorized" }, 401);
      }
      try {
        return json(await store.resyncSections());
      } catch (err) {
        return json({ error: "Resync failed", detail: String(err) }, 500);
      }
    }

    // Reject SSE polling — MCP clients expecting Streamable HTTP SSE will
    // reconnect in a tight loop if we reply 200.  Return 405 so they stop.
    if (request.method === "GET" && url.pathname === "/mcp" && request.headers.get("Accept")?.includes("text/event-stream")) {
      return new Response("SSE not supported. Use POST with JSON-RPC 2.0.", {
        status: 405,
        headers: { "Allow": "POST", ...CORS_HEADERS },
      });
    }

    // Health check / info
    if (request.method === "GET" && url.pathname === "/mcp") {
      const slugs = await store.getAllSlugs();
      return json({
        name: "books-for-agents",
        version: "1.0.0",
        description: "Open source knowledge base of book summaries for AI agents",
        mcp: "Use POST /mcp with JSON-RPC 2.0 to interact",
        books: slugs.length,
        tools: TOOLS.map((t) => t.name),
      });
    }

    // MCP endpoint
    if (request.method === "POST" && (url.pathname === "/" || url.pathname === "/mcp")) {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return json(
          { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } },
          400
        );
      }

      const clientId = request.headers.get("CF-Connecting-IP") ?? "unknown";
      const messages: JsonRpcRequest[] = Array.isArray(body) ? body : [body as JsonRpcRequest];
      const responses: JsonRpcResponse[] = [];

      for (const msg of messages) {
        const res = await handleMessage(msg, store, env, clientId);
        if (res) responses.push(res);
      }

      if (responses.length === 0) {
        return new Response(null, { status: 202, headers: CORS_HEADERS });
      }

      return json(responses.length === 1 ? responses[0] : responses);
    }

    // Session delete (stateless — always OK)
    if (request.method === "DELETE") {
      return new Response(null, { status: 200, headers: CORS_HEADERS });
    }

    // Catalog API
    if (request.method === "GET" && url.pathname === "/api/catalog") {
      const books = await store.getRecentBooksMeta(100);
      return new Response(JSON.stringify(books), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=300, s-maxage=3600",
          ...CORS_HEADERS,
        },
      });
    }

    // Sitemap
    if (isRead && url.pathname === "/sitemap.xml") {
      return xml(await buildSitemap(store));
    }

    if (isRead) {
      // /books/ and /books are one page: keep a single URL for it.
      if (/^(\/(pt|es))?\/(books|categories|authors|topics|guides)\/(.*\/)?$|^\/(pt|es)\/$/.test(url.pathname)) {
        return Response.redirect(`${url.origin}${url.pathname.replace(/\/+$/, "")}${url.search}`, 301);
      }
      const page = await renderSitePage(url.pathname, store);
      if (page) return page;
    }

    return json({ error: "Not found" }, 404);
  },
};
