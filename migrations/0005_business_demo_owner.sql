ALTER TABLE business_demos ADD COLUMN user_id TEXT;

CREATE INDEX IF NOT EXISTS business_demos_user_idx ON business_demos(user_id);
