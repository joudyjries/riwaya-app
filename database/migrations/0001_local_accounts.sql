-- The inspected local database contained only d1_migrations. Additive foundation;
-- no data deletion, mock-data import, default users or default passwords.
PRAGMA foreign_keys = ON;
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  email TEXT COLLATE NOCASE UNIQUE,
  phone TEXT UNIQUE,
  password_hash TEXT,
  role TEXT NOT NULL CHECK(role IN ('admin','customer')),
  status TEXT NOT NULL CHECK(status IN ('pending_activation','active','suspended','disabled')),
  language TEXT NOT NULL DEFAULT 'ar' CHECK(language IN ('ar','en')),
  city TEXT NOT NULL DEFAULT '',
  auth_version INTEGER NOT NULL DEFAULT 0,
  last_login_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK(email IS NOT NULL OR phone IS NOT NULL)
);
CREATE TABLE customers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
  internal_notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  auth_version INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  authenticated_at TEXT NOT NULL,
  last_used_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);
CREATE INDEX sessions_user ON sessions(user_id,revoked_at,expires_at);
CREATE TABLE account_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('activation','reset')),
  token_hash TEXT NOT NULL UNIQUE,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  revoked_at TEXT,
  consume_nonce TEXT
);
CREATE INDEX account_tokens_user ON account_tokens(user_id,kind,revoked_at);
CREATE TABLE recovery_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  identifier TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','issued','closed')),
  verified_by TEXT REFERENCES users(id),
  verified_at TEXT,
  verification_note TEXT,
  verified_channel TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX recovery_pending ON recovery_requests(status,created_at);
CREATE TABLE auth_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL
);
-- Ownership-only records. Full invitation/RSVP business persistence is Phase 5.
CREATE TABLE invitations (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  slug TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft',
  event_date TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX invitations_customer ON invitations(customer_id,created_at);
CREATE TRIGGER preserve_last_admin_update BEFORE UPDATE OF role,status ON users
WHEN OLD.role='admin' AND OLD.status='active' AND (NEW.role!='admin' OR NEW.status!='active')
AND (SELECT COUNT(*) FROM users WHERE role='admin' AND status='active')<=1
BEGIN SELECT RAISE(ABORT,'LAST_ACTIVE_ADMIN'); END;
CREATE TRIGGER preserve_last_admin_delete BEFORE DELETE ON users
WHEN OLD.role='admin' AND OLD.status='active'
AND (SELECT COUNT(*) FROM users WHERE role='admin' AND status='active')<=1
BEGIN SELECT RAISE(ABORT,'LAST_ACTIVE_ADMIN'); END;
