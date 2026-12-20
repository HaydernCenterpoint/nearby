ALTER TABLE business_demos ADD COLUMN user_id TEXT;

CREATE INDEX IF NOT EXISTS business_demos_user_idx ON business_demos(user_id);

CREATE TABLE IF NOT EXISTS demo_generation_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS demo_generation_events_user_created_idx
  ON demo_generation_events(user_id, created_at);
