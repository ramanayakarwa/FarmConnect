BEGIN;
CREATE OR REPLACE FUNCTION farmconnect_notify_event() RETURNS trigger AS $$
DECLARE recipient integer; message_text text;
BEGIN
 IF TG_OP='INSERT' THEN
  SELECT owner_id INTO recipient FROM equipment WHERE id=NEW.equipment_id;
  message_text='New booking request #'||NEW.id;
 ELSE
  recipient=NEW.farmer_id;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
   IF NEW.status='cancelled' THEN SELECT owner_id INTO recipient FROM equipment WHERE id=NEW.equipment_id; END IF;
   message_text='Booking #'||NEW.id||': '||replace(NEW.status,'_',' ');
  ELSIF NEW.payment_status IS DISTINCT FROM OLD.payment_status AND NEW.payment_status='paid' THEN
   message_text='Payment received for booking #'||NEW.id;
  ELSIF NEW.feedback_rating IS DISTINCT FROM OLD.feedback_rating THEN
   SELECT owner_id INTO recipient FROM equipment WHERE id=NEW.equipment_id;
   message_text='Feedback received for booking #'||NEW.id;
  END IF;
 END IF;
 IF message_text IS NOT NULL THEN
  INSERT INTO notifications(user_id,booking_id,message)
   SELECT recipient,NEW.id,message_text FROM users WHERE id=recipient AND notifications_enabled=true;
 END IF;
 RETURN NEW;
END; $$ LANGUAGE plpgsql;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_trigger t JOIN pg_proc p ON t.tgfoid=p.oid
 WHERE t.tgrelid='bookings'::regclass AND NOT t.tgisinternal AND p.proname IN ('notify_booking_event','farmconnect_notify_event')) THEN
  CREATE TRIGGER farmconnect_booking_notifications AFTER INSERT OR UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION farmconnect_notify_event();
 END IF;
END; $$;
COMMIT;
