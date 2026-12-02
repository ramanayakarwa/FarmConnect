BEGIN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS provider_verified boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS admin_audit(id bigserial PRIMARY KEY,admin_id integer REFERENCES users(id),action text NOT NULL,target_id integer,created_at timestamptz NOT NULL DEFAULT now());
COMMIT;
