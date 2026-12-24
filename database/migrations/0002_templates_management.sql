PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS template_categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO template_categories (id, slug, name_ar, name_en, sort_order, created_at, updated_at) VALUES
  ('wedding', 'wedding', 'زفاف', 'Wedding', 1, '2026-12-24T00:00:00.000Z', '2026-12-24T00:00:00.000Z'),
  ('engagement', 'engagement', 'خطوبة', 'Engagement', 2, '2026-12-24T00:00:00.000Z', '2026-12-24T00:00:00.000Z'),
  ('graduation', 'graduation', 'تخرج', 'Graduation', 3, '2026-12-24T00:00:00.000Z', '2026-12-24T00:00:00.000Z'),
  ('birth', 'birth', 'مولود جديد', 'New baby', 4, '2026-12-24T00:00:00.000Z', '2026-12-24T00:00:00.000Z'),
  ('birthday', 'birthday', 'عيد ميلاد', 'Birthday', 5, '2026-12-24T00:00:00.000Z', '2026-12-24T00:00:00.000Z'),
  ('opening', 'opening', 'افتتاح', 'Opening', 6, '2026-12-24T00:00:00.000Z', '2026-12-24T00:00:00.000Z'),
  ('conference', 'conference', 'مؤتمر', 'Conference', 7, '2026-12-24T00:00:00.000Z', '2026-12-24T00:00:00.000Z'),
  ('special', 'special', 'مناسبة خاصة', 'Special occasion', 8, '2026-12-24T00:00:00.000Z', '2026-12-24T00:00:00.000Z');

CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug TEXT NOT NULL COLLATE NOCASE UNIQUE,
  category_id TEXT NOT NULL REFERENCES template_categories(id) ON DELETE RESTRICT,
  description_ar TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  preview_image TEXT CHECK(preview_image IS NULL OR lower(trim(preview_image)) NOT LIKE 'data:%'),
  demo_url TEXT,
  price REAL CHECK(price IS NULL OR price >= 0),
  currency TEXT NOT NULL DEFAULT 'SYP',
  status TEXT NOT NULL DEFAULT 'coming_soon' CHECK(status IN ('ready', 'coming_soon')),
  is_published INTEGER NOT NULL DEFAULT 0 CHECK(is_published IN (0, 1)),
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK(is_featured IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK(
    (preview_image IS NOT NULL AND length(trim(preview_image)) > 0)
    OR (demo_url IS NOT NULL AND length(trim(demo_url)) > 0)
  )
);

CREATE INDEX IF NOT EXISTS templates_category_status ON templates(category_id, status, is_published);
CREATE INDEX IF NOT EXISTS templates_sort_order ON templates(sort_order, created_at);

ALTER TABLE invitations ADD COLUMN template_id TEXT REFERENCES templates(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS invitations_template ON invitations(template_id);
