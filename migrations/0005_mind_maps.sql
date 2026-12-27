-- Mind map of a summary, one per language, shown at /books/:slug/mind-map.
-- `content` is a nested Markdown list: "- Label: optional note".
CREATE TABLE mind_maps (
  slug       TEXT NOT NULL REFERENCES books(slug) ON DELETE CASCADE,
  language   TEXT NOT NULL CHECK (language IN ('en', 'pt', 'es')),
  content    TEXT NOT NULL,
  -- YYYY-MM-DD, used as <lastmod> in the sitemap.
  updated_at TEXT NOT NULL DEFAULT (date('now')),
  PRIMARY KEY (slug, language)
);
