BEGIN;
ALTER TABLE complaints
  ADD COLUMN IF NOT EXISTS shared_provider_id integer REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS provider_reply text;

CREATE OR REPLACE FUNCTION farmconnect_complaint_alert() RETURNS trigger AS $$
DECLARE recipient integer; note text;
BEGIN
  IF TG_OP='INSERT' THEN
    recipient := NEW.shared_provider_id;
    note := 'New shared complaint';
  ELSIF NEW.provider_reply IS DISTINCT FROM OLD.provider_reply THEN
    recipient := NEW.user_id;
    note := 'Provider replied to your complaint';
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    recipient := NEW.user_id;
    note := 'Complaint status: ' || NEW.status;
  END IF;
  IF recipient IS NOT NULL THEN
    INSERT INTO notifications(user_id,booking_id,message)
    SELECT id,NEW.booking_id,note || ' (booking #' || NEW.booking_id || ')'
    FROM users WHERE id=recipient AND notifications_enabled;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS farmconnect_complaint_alert ON complaints;
CREATE TRIGGER farmconnect_complaint_alert AFTER INSERT OR UPDATE ON complaints
FOR EACH ROW EXECUTE FUNCTION farmconnect_complaint_alert();
COMMIT;
