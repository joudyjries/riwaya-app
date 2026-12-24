PRAGMA foreign_keys = ON;

ALTER TABLE template_categories ADD COLUMN description_ar TEXT NOT NULL DEFAULT '';
ALTER TABLE template_categories ADD COLUMN description_en TEXT NOT NULL DEFAULT '';
ALTER TABLE template_categories ADD COLUMN cover_image TEXT CHECK(cover_image IS NULL OR lower(trim(cover_image)) NOT LIKE 'data:%');
ALTER TABLE template_categories ADD COLUMN is_visible INTEGER NOT NULL DEFAULT 1 CHECK(is_visible IN (0, 1));

CREATE INDEX IF NOT EXISTS template_categories_visible_order ON template_categories(is_visible, sort_order, id);
