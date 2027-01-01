-- =============================================================================
-- FizikTrack PBD — Skema Pangkalan Data Cloudflare D1 (SQLite)
-- Nota: Worker juga membina jadual ini secara automatik jika belum wujud.
-- =============================================================================

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kelas TEXT NOT NULL,
  ic_mock TEXT DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_students_kelas ON students (kelas);

CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  chapter_id TEXT NOT NULL,
  sp_code TEXT NOT NULL,
  method TEXT NOT NULL,
  tp INTEGER NOT NULL CHECK (tp BETWEEN 1 AND 6),
  date TEXT NOT NULL,
  note TEXT DEFAULT '',
  photo_data TEXT DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_records_student ON records (student_id);
CREATE INDEX IF NOT EXISTS idx_records_chapter ON records (chapter_id);
CREATE INDEX IF NOT EXISTS idx_records_date ON records (date);

CREATE TABLE IF NOT EXISTS interventions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  chapter_id TEXT NOT NULL,
  category TEXT NOT NULL,
  strategy TEXT NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL,
  outcome_note TEXT DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_interventions_student ON interventions (student_id);

CREATE TABLE IF NOT EXISTS final_reports (
  student_id TEXT PRIMARY KEY,
  tp INTEGER NOT NULL CHECK (tp BETWEEN 1 AND 6),
  comment TEXT DEFAULT '',
  verified INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
