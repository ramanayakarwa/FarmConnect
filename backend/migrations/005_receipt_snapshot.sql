-- Preserve equipment details at the time of booking.
-- This keeps historical receipts accurate if equipment details change.

ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS equipment_name_snapshot VARCHAR(100);

ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS rate_snapshot DECIMAL(10, 2);