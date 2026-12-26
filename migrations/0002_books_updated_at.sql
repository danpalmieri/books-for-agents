-- Date (YYYY-MM-DD) of the last content change, used as <lastmod> in the sitemap.
-- Existing rows stay NULL: their real dates are unknown, and the sitemap omits
-- the tag rather than publishing a made-up one.
ALTER TABLE books ADD COLUMN updated_at TEXT;
