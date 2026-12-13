-- Backward-compatible dashboard state migration.
-- Apply after payment-auth.sql in the NotesHub D1 database.
-- One row belongs to one authenticated student; browser-local state remains a fallback.

CREATE TABLE IF NOT EXISTS noteshub_dashboard_states (
  user_id TEXT PRIMARY KEY,
  state_json TEXT NOT NULL,
  state_version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES payment_users(user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS noteshub_dashboard_states_updated_idx
  ON noteshub_dashboard_states(updated_at);
