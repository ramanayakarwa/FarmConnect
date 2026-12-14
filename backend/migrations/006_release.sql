BEGIN;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS start_time time;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS end_time time;
ALTER TABLE users ADD COLUMN IF NOT EXISTS privacy_version text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS privacy_accepted_at timestamptz;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancellation_policy text;
CREATE TABLE IF NOT EXISTS equipment_photos (
  equipment_id integer PRIMARY KEY REFERENCES equipment(id) ON DELETE CASCADE,
  jpeg bytea NOT NULL
);
DROP TRIGGER IF EXISTS farmconnect_save_photo ON equipment;
ALTER TABLE equipment ALTER COLUMN image TYPE text;
CREATE OR REPLACE FUNCTION farmconnect_photo() RETURNS trigger AS $$
BEGIN
  IF NEW.image LIKE 'data:image/jpeg;base64,%' THEN
    INSERT INTO equipment_photos VALUES (NEW.id,decode(substr(NEW.image,24),'base64'))
      ON CONFLICT (equipment_id) DO UPDATE SET jpeg=EXCLUDED.jpeg;
    NEW.image := '/uploads/photo/' || NEW.id || '/' || md5(NEW.image);
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;
-- Defer the FK so a photo and a new listing can be inserted in one statement.
ALTER TABLE equipment_photos ALTER CONSTRAINT equipment_photos_equipment_id_fkey DEFERRABLE INITIALLY DEFERRED;
DROP TRIGGER IF EXISTS farmconnect_save_photo ON equipment;
CREATE TRIGGER farmconnect_save_photo BEFORE INSERT OR UPDATE OF image ON equipment
FOR EACH ROW EXECUTE FUNCTION farmconnect_photo();
CREATE TABLE IF NOT EXISTS push_devices (
 token text PRIMARY KEY, user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS push_jobs (
 notification_id integer REFERENCES notifications(id) ON DELETE CASCADE,
 token text REFERENCES push_devices(token) ON DELETE CASCADE,
 user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 attempts integer NOT NULL DEFAULT 0, due_at timestamptz NOT NULL DEFAULT now(),
 ticket text, done boolean NOT NULL DEFAULT false, PRIMARY KEY(notification_id,token)
);
CREATE OR REPLACE FUNCTION farmconnect_queue_push() RETURNS trigger AS $$
BEGIN
 INSERT INTO push_jobs(notification_id,token,user_id)
 SELECT NEW.id,token,NEW.user_id FROM push_devices WHERE user_id=NEW.user_id;
 RETURN NEW;
END; $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS farmconnect_queue_push ON notifications;
CREATE TRIGGER farmconnect_queue_push AFTER INSERT ON notifications FOR EACH ROW EXECUTE FUNCTION farmconnect_queue_push();
COMMIT;
