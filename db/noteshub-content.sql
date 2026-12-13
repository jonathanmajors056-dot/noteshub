-- Additive NotesHub V2 content-management tables.
-- These tables hold metadata and versioned structured drafts; bulk files remain
-- behind the existing protected-asset path or an explicitly configured bucket.

CREATE TABLE IF NOT EXISTS noteshub_content_versions (
  content_id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  unit_index INTEGER NOT NULL,
  version INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'review', 'approved', 'published', 'rejected')),
  content_json TEXT NOT NULL,
  source_json TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  quality_score INTEGER,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('unreviewed', 'passed', 'failed', 'needs-review')),
  approval_note TEXT,
  created_by TEXT NOT NULL,
  approved_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(subject_id, unit_index, version)
);

CREATE INDEX IF NOT EXISTS noteshub_content_subject_idx
  ON noteshub_content_versions(subject_id, unit_index, version DESC);
CREATE INDEX IF NOT EXISTS noteshub_content_status_idx
  ON noteshub_content_versions(status, updated_at DESC);

CREATE TABLE IF NOT EXISTS noteshub_generation_jobs (
  job_id TEXT PRIMARY KEY,
  job_type TEXT NOT NULL CHECK (job_type IN ('generate', 'verify')),
  subject_id TEXT NOT NULL,
  unit_index INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  input_hash TEXT,
  provider TEXT NOT NULL DEFAULT 'none',
  cost_microunits INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  requested_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS noteshub_generation_status_idx
  ON noteshub_generation_jobs(status, created_at ASC);

CREATE TABLE IF NOT EXISTS noteshub_content_feedback (
  feedback_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  unit_index INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('incorrect', 'unclear', 'missing', 'other')),
  message TEXT NOT NULL,
  source_version INTEGER,
  status TEXT NOT NULL CHECK (status IN ('open', 'reviewed', 'resolved')) DEFAULT 'open',
  created_at TEXT NOT NULL,
  resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS noteshub_feedback_status_idx
  ON noteshub_content_feedback(status, created_at DESC);
CREATE INDEX IF NOT EXISTS noteshub_feedback_subject_idx
  ON noteshub_content_feedback(subject_id, unit_index, created_at DESC);

CREATE TABLE IF NOT EXISTS noteshub_resources (
  resource_id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  unit_index INTEGER NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('syllabus', 'reference', 'diagram', 'attachment')),
  storage_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  content_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'review', 'published', 'rejected')) DEFAULT 'draft',
  uploaded_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS noteshub_resources_subject_idx
  ON noteshub_resources(subject_id, unit_index, status, created_at DESC);

-- Privacy-preserving aggregate learning signals. No student identifier is stored;
-- only bounded counts by unit and signal type are retained for admin prioritization.
CREATE TABLE IF NOT EXISTS noteshub_content_signals (
  signal_key TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  unit_index INTEGER NOT NULL,
  signal_type TEXT NOT NULL CHECK (signal_type IN ('practice_correct', 'practice_incorrect')),
  signal_count INTEGER NOT NULL DEFAULT 0,
  last_seen_at TEXT NOT NULL,
  UNIQUE(subject_id, unit_index, signal_type)
);

CREATE INDEX IF NOT EXISTS noteshub_content_signals_priority_idx
  ON noteshub_content_signals(signal_type, signal_count DESC, last_seen_at DESC);
