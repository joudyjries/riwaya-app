PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  draft_id TEXT,
  template_id TEXT NOT NULL,
  template_name_ar TEXT NOT NULL,
  template_name_en TEXT NOT NULL,
  occasion_id TEXT NOT NULL,
  package_id TEXT NOT NULL,
  package_name_ar TEXT NOT NULL,
  package_name_en TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK(status IN ('draft', 'pending_review', 'awaiting_payment', 'in_progress', 'awaiting_approval', 'completed', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid', 'partial', 'paid', 'refunded', 'failed')),
  currency TEXT NOT NULL DEFAULT 'SYP',
  subtotal REAL NOT NULL DEFAULT 0 CHECK(subtotal >= 0),
  total REAL NOT NULL DEFAULT 0 CHECK(total >= 0),
  due_amount REAL NOT NULL DEFAULT 0 CHECK(due_amount >= 0),
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  event_title TEXT NOT NULL,
  host_names TEXT NOT NULL,
  event_date TEXT NOT NULL,
  event_time TEXT NOT NULL,
  venue TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  map_url TEXT NOT NULL DEFAULT '',
  invitation_text TEXT NOT NULL,
  guest_notes TEXT NOT NULL DEFAULT '',
  order_notes TEXT NOT NULL DEFAULT '',
  admin_notes TEXT NOT NULL DEFAULT '',
  delivery_date TEXT,
  event_details_json TEXT NOT NULL,
  theme_json TEXT NOT NULL,
  sections_json TEXT NOT NULL,
  features_json TEXT NOT NULL,
  media_json TEXT NOT NULL,
  pricing_json TEXT NOT NULL,
  status_history_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS orders_status_created ON orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_template ON orders(template_id);
CREATE INDEX IF NOT EXISTS orders_contact_email ON orders(contact_email);
