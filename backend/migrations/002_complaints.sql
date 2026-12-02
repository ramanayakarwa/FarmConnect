BEGIN;
CREATE TABLE IF NOT EXISTS complaints (
 id serial PRIMARY KEY, booking_id integer NOT NULL REFERENCES bookings(id),
 user_id integer NOT NULL REFERENCES users(id), description text NOT NULL,
 status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','reviewing','resolved')),
 resolution text, created_at timestamptz NOT NULL DEFAULT now());
COMMIT;
