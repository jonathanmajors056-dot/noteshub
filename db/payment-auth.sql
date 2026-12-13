-- QA migration for authenticated student ownership and protected fulfillment.
-- Apply once after payment-ledger.sql.

CREATE TABLE IF NOT EXISTS payment_users (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_sessions (
  session_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES payment_users(user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS payment_sessions_user_idx ON payment_sessions(user_id);
CREATE INDEX IF NOT EXISTS payment_sessions_expiry_idx ON payment_sessions(expires_at);

-- Managed-auth bridge identities. The provider subject, not a browser-supplied
-- email or user ID, is the durable identity used by payment ownership rows.
CREATE TABLE IF NOT EXISTS payment_external_identities (
  provider TEXT NOT NULL,
  subject TEXT NOT NULL,
  user_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (provider, subject),
  FOREIGN KEY (user_id) REFERENCES payment_users(user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS payment_external_identities_user_idx ON payment_external_identities(user_id);

CREATE TABLE IF NOT EXISTS order_subjects (
  order_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES payment_users(user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS order_subjects_user_idx ON order_subjects(user_id);

CREATE TABLE IF NOT EXISTS refunds (
  refund_id TEXT PRIMARY KEY,
  payment_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL,
  status TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (payment_id) REFERENCES payments(payment_id)
);

CREATE INDEX IF NOT EXISTS refunds_payment_id_idx ON refunds(payment_id);

CREATE TABLE IF NOT EXISTS protected_assets (
  asset_key TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  content BLOB NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS protected_asset_chunks (
  asset_key TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  content BLOB NOT NULL,
  PRIMARY KEY (asset_key, chunk_index),
  FOREIGN KEY (asset_key) REFERENCES protected_assets(asset_key) ON DELETE CASCADE
);
