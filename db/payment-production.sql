-- Production-only additions for the payment ledger.
-- Apply after payment-ledger.sql and payment-auth.sql in a production D1 database.
-- The QA database may omit this table while the QA-only recovery path is exercised.

CREATE TABLE IF NOT EXISTS reconciliation_attempts (
  attempt_id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('captured', 'pending', 'not_found', 'provider_error', 'ledger_error', 'rejected')),
  provider_status TEXT,
  payment_id TEXT,
  attempted_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (user_id) REFERENCES payment_users(user_id)
);

CREATE INDEX IF NOT EXISTS reconciliation_attempts_order_idx ON reconciliation_attempts(order_id, attempted_at);
CREATE INDEX IF NOT EXISTS reconciliation_attempts_user_idx ON reconciliation_attempts(user_id, attempted_at);
CREATE INDEX IF NOT EXISTS webhook_events_payment_idx ON webhook_events(payment_id, received_at);
