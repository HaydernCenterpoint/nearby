CREATE TABLE IF NOT EXISTS business_demos (
  id TEXT PRIMARY KEY,
  place_json TEXT NOT NULL,
  demo_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS business_demos_created_idx ON business_demos(created_at);
