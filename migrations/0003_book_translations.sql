-- Portuguese and Spanish versions of the summaries in `books`, which stays the
-- English original. Year, author, category and ISBN are read from there.
-- A book with no row for a language is in the translation backlog.
CREATE TABLE book_translations (
  slug                TEXT NOT NULL REFERENCES books(slug) ON DELETE CASCADE,
  language            TEXT NOT NULL CHECK (language IN ('pt', 'es')),
  title               TEXT NOT NULL,
  tags                TEXT NOT NULL DEFAULT '[]',
  content             TEXT NOT NULL,
  one_liner           TEXT NOT NULL DEFAULT '',
  section_ideas       TEXT NOT NULL DEFAULT '',
  section_frameworks  TEXT NOT NULL DEFAULT '',
  section_quotes      TEXT NOT NULL DEFAULT '',
  section_connections TEXT NOT NULL DEFAULT '',
  section_when_to_use TEXT NOT NULL DEFAULT '',
  -- YYYY-MM-DD, used as <lastmod> in the sitemap.
  updated_at          TEXT NOT NULL DEFAULT (date('now')),
  PRIMARY KEY (slug, language)
);
