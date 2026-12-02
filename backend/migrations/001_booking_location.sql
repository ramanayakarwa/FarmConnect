BEGIN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS notifications_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version integer NOT NULL DEFAULT 0;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS pricing_type varchar(20) NOT NULL DEFAULT 'per_day';
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS latitude double precision;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS longitude double precision;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS district varchar(100);
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS state varchar(100);
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS model varchar(100);
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS horsepower numeric(8,2);
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS operator_included boolean NOT NULL DEFAULT false;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS total_amount numeric(12,2);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS pricing_type varchar(20);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_timing varchar(20) DEFAULT 'pay_later';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_status varchar(20) NOT NULL DEFAULT 'pending';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS service_status varchar(20);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS farm_location text;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS farm_latitude double precision;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS farm_longitude double precision;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS completed_at timestamptz;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS paid_at timestamptz;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS feedback_rating integer;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS feedback_text text;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS feedback_at timestamptz;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0;
UPDATE bookings SET service_status=status WHERE service_status IS NULL;
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS booking_status_check;
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings ADD CONSTRAINT booking_status_check CHECK(status IN
 ('pending','accepted','on_the_way','arrived','work_started','completed','rejected','cancelled')) NOT VALID;
CREATE INDEX IF NOT EXISTS booking_reservations ON bookings(equipment_id,start_date,end_date);
CREATE TABLE IF NOT EXISTS password_resets (
 user_id integer PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 token_hash text NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS auth_limits (key text PRIMARY KEY, hits integer NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS notifications (
 id serial PRIMARY KEY, user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 booking_id integer REFERENCES bookings(id) ON DELETE SET NULL,
 message text NOT NULL, read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS notification_user_time ON notifications(user_id,created_at DESC);
-- Enforce forward transitions even if another API or old binary writes directly.
CREATE OR REPLACE FUNCTION guard_booking_progress() RETURNS trigger AS $$
BEGIN
 IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
  (OLD.status='pending' AND NEW.status IN ('accepted','rejected','cancelled')) OR
  (OLD.status='accepted' AND NEW.status='on_the_way') OR
  (OLD.status='on_the_way' AND NEW.status='arrived') OR
  (OLD.status='arrived' AND NEW.status='work_started') OR
  (OLD.status='work_started' AND NEW.status='completed')) THEN
  RAISE EXCEPTION 'Booking cannot move backwards or skip stages' USING ERRCODE='23514';
 END IF;
 NEW.service_status=NEW.status;
 NEW.revision=OLD.revision+1;
 RETURN NEW;
END; $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS guard_booking_progress ON bookings;
CREATE TRIGGER guard_booking_progress BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION guard_booking_progress();
COMMIT;
