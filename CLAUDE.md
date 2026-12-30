# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Books for Agents is an open-source knowledge base of structured book summaries served to AI agents via MCP (Model Context Protocol). It runs as a Cloudflare Worker HTTP server (`src/worker.ts`) with D1 as the single source of truth for all data.

## Commands

```bash
npm run dev:worker     # Run Worker locally on localhost:8787
npm run deploy         # Deploy to Cloudflare Workers
npm run db:migrate     # Apply D1 migrations (production)
npm run db:migrate:local # Apply D1 migrations (local)
npm run db:reindex     # Reindex Vectorize embeddings
```

## Architecture

### Single Server Target

- **HTTP Worker** (`src/worker.ts`): Cloudflare Worker implementing JSON-RPC 2.0 manually (no MCP SDK). Reads/writes data from Cloudflare D1 database. Deployed to `booksforagents.com/mcp`.

The server exposes 15 MCP tools and 2 resource types. Write operations (`submit_book`, `submit_translation`, `submit_mind_map`, `suggest_book`) go directly to D1.

### Data Flow

All book data lives in D1. `submit_book` parses markdown content in English, Portuguese and Spanish and inserts all three into D1, plus the English one into Vectorize. `suggest_book` inserts directly into the backlog table.

### Languages

English is the original and lives in `books`. Portuguese (`pt`) and Spanish (`es`) versions live in `book_translations`, keyed by slug and language; year, author, category and ISBN always come from `books`.

- Pages share one path, prefixed by `/pt` or `/es`. A book without a translation redirects (302) from the prefixed URL to the English page, and lists in that language link to the English page with a label.
- Each page declares the languages it exists in (`langs` in `Locale`), which drives `hreflang` and the language switcher.
- The translation backlog is derived: any published book with no row for a language is in it. `PRIORITY` in `src/tools/translations.ts` sets which come first.
- The search index is English. A query in another language is translated by Workers AI before searching.

### Mind Maps

A book can have a mind map per language, in `mind_maps`, shown at `/books/:slug/mind-map`. It is stored as a nested Markdown list (`- Label: optional note`), and the book is the centre. The English map is checked against the summary; the others must have the same shape as the English one. The page is that list in HTML, and `public/mind-map.js` lays the same elements out as a map.

### Key Modules

- `src/utils/markdown-parser.ts`: Custom frontmatter parser and section extractor. `parseBookFromContent(raw, slug)` parses raw markdown into a `Book` object. Supports bilingual headings (EN/PT).
- `src/utils/embeddings.ts`: Embedding text builder and score fusion for hybrid search (FTS + Vectorize).
- `src/store/book-store.ts`: `BookStore` interface with read and write methods.
- `src/store/d1-store.ts`: `D1BookStore` — D1 implementation with FTS5 search, Vectorize hybrid search, and write methods (`insertBook`, `insertBacklogEntry`, `updateBacklogStatus`).
- `src/i18n/`: `lang.ts` (languages, URL prefixes, Markdown labels), `ui.ts` (all interface copy, typed so that no language can miss a string) and `topics.ts` (translated topics).
- `src/tools/claims.ts`: Reservations of backlog items (`backlog_claims` table). `generate_book`, `translate_book` and `generate_mind_map` reserve what they hand out for an hour (translations per language, the rest per book), so two agents never get the same item. Submitting does not require a claim.
- `src/tools/summary-guide.ts`: What `generate_book` tells agents: rules, template and example. Agents copy the example closely, so check its facts, and change it together with `validateSubmission`.
- `src/tools/translations.ts`: Translation backlog, `translate_book`, `submit_translation` and the rules given to agents.
- `src/utils/mind-map.ts`: Parser, limits and validation of mind maps. `src/tools/mind-maps.ts` holds the three tools and the rules given to agents.
- `src/tools/`: Each tool is a pure function receiving `BookStore` and returning results.
- `src/pages/`: Server-rendered site pages. `home.ts` renders `/`, listing only the books picked in `featured.ts` (its search covers the whole catalog, and its 3D shelf draws random books on each visit); `layout.ts` holds the shared head, nav, footer and page shell; `hubs.ts` renders `/books`, `/categories/*`, `/authors/*` and `/topics/*`; `book-detail.ts` renders `/books/:slug` and treats submitted Markdown as untrusted (raw HTML is escaped, links limited to http(s) and site paths); `topics.ts` is the curated topic content (add a topic there and it gets a page, links and a sitemap entry).
- `public/`: Static assets. `site.css` is the only stylesheet. `cover.js` draws each book's cover from its slug, title and category; `hero.js` is the three.js shelf on the home page; `home.js` and `book.js` add interaction; `mind-map.js` draws the mind map page. The "Save PDF" button of a book page prints it, so the PDF's layout is the `@media print` block of `site.css`. Every page must work without these scripts.
- `src/utils/seo.ts`: Titles, descriptions, canonical origin (`SITE_URL`), author splitting and related-book selection.
- `src/types.ts`: Core `Book` and `BookMetadata` interfaces.

### Book Content

Books are stored in the D1 `books` table. Categories: business, psychology, technology, self-improvement. Each book has 5 required sections: Key Ideas, Frameworks and Models, Key Quotes, Connections with Other Books, When to Use This Knowledge. The instructions, template and example that `generate_book` returns are in `src/tools/summary-guide.ts`; the `generation_assets` table is no longer read.

## Content Standards

- Book summaries must have all required frontmatter fields, valid category, all 5 sections, 3 to 8 key ideas, a "**Practical application:**" in each, and a one-liner summary.
- The original must be in English, and `submit_book` requires its Portuguese and Spanish translations. The labels of each language are in `SUMMARY_LABELS`.
- Connections between books use `[[slug]]` format referencing existing books only.

These standards are enforced server-side by `src/utils/validation.ts`, which every
write tool runs before touching D1:

- `validateSubmission` — slug shape, complete frontmatter, valid category and ISBN, minimum
  content and per-section length, one-sentence summary, number of key ideas, "**Practical application:**" in each,
  duplicate titles, and `[[slug]]` cross-references that resolve to published books.
- `validateTranslation` — compares a translation with its original: language, length,
  headings, practical applications, `[[slug]]` references and no added links.
- `validateSuggestion` — title/author/category sanity for backlog entries.
- `testArtifactReason` — name heuristic for synthetic entries ("A Very Unique Test
  Book XYZ123" by "Test Author"). Deliberately conservative: real titles containing
  "test" (Test Driven Development, The Mom Test) must pass. Changes to the token
  lists should be checked against the whole catalog for false positives.

`submit_book` is additionally rate limited per IP to 3/min, and `submit_translation`,
`submit_mind_map`, `suggest_book`, `generate_book`, `translate_book` and `generate_mind_map` to 10/min, via the `SUBMIT_LIMITER` / `SUGGEST_LIMITER` bindings in `wrangler.toml`.

## MCP Registry

`server.json` is the server's entry in the official MCP Registry, as `io.github.danpalmieri/books-for-agents`. Merging a change to it into `main` publishes it (`.github/workflows/publish-mcp.yml`). A published version cannot be changed, so bump `version` there, and in `src/worker.ts`, with every change.

## Environment Variables

- `ADMIN_TOKEN`: Required for the `/_admin/reindex` and `/_admin/resync-sections`
  endpoints. Set as Cloudflare secret.
- `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`: GitHub Actions secrets for deployment.
