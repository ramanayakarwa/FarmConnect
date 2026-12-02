# Research evidence — collect, do not invent

## Architecture
```mermaid
flowchart TD
 A[Expo farmer and provider app] --> B[Express API on Vercel]
 B --> C[Neon PostgreSQL]
 A --> D[Device GPS and map renderer]
 A --> E[Google Maps directions]
 B --> F[SMTP password reset email]
```

## Main database relationships
```mermaid
erDiagram
 users ||--o{ equipment : owns
 users ||--o{ bookings : requests
 equipment ||--o{ bookings : reserved
 users ||--o{ notifications : receives
 bookings ||--o{ notifications : generates
 bookings ||--o{ complaints : concerns
 users ||--o{ complaints : files
 users ||--o| password_resets : requests
 users ||--o{ admin_audit : performs
```

Exact fields: backend/src/database/schema.sql plus backend/migrations/*.sql. Original defaults are legacy definitions; new workflow fields are in migrations. package-lock.json files record exact dependency versions. This release preserves Expo SDK58/React Native0.88 from the repository and adds its bundled-compatible location/map packages. Vercel root remains backend; production branch remains main.

## Inventory on YOUR actual database
```sql
SELECT 'users' AS kind,count(*) FROM users
UNION ALL SELECT 'equipment',count(*) FROM equipment
UNION ALL SELECT 'bookings',count(*) FROM bookings;
SELECT role,count(*) FROM users GROUP BY role;
SELECT status,count(*) FROM bookings GROUP BY status;
SELECT id,status,total_amount FROM bookings WHERE total_amount IS NULL;
SELECT a.id AS booking_a,b.id AS booking_b,a.equipment_id
FROM bookings a JOIN bookings b ON a.equipment_id=b.equipment_id AND a.id<b.id
AND a.start_date<=b.end_date AND a.end_date>=b.start_date
WHERE a.status IN ('accepted','on_the_way','arrived','work_started','completed')
AND b.status IN ('accepted','on_the_way','arrived','work_started','completed');
```

Do not delete or automatically rewrite conflicts. Identify whether they are old demonstrations or genuine reservations. Label sample/demo counts explicitly in a paper.

## Test methodology
`npm test` in backend runs Node tests with PGlite (the PostgreSQL engine compiled to WASM). API tests invoke the actual Express routes on loopback, with the production pool replaced by an isolated test DB and SMTP replaced by a capture stub. No real customer records or real emails are touched. The DATE parser is configured to match node-postgres's YYYY-MM-DD handling.

These tests cover sequential overlap detection and locking code paths, not a true multi-connection production PostgreSQL race. Test simultaneous provider acceptance in staging separately. JavaScript export verifies module bundling, not physical GPS, native configuration, delivery, or real-device UI.

## Device test record
For each case, record build version, backend commit, phone/OS, steps, expected result, actual result, pass/fail and screenshot reference. Cases: booking journey/reopen, overlap, two simultaneous accepts, permission denied, GPS off, GPS outdoors, pin correction, district/radius search, map markers, directions, password recovery, payments/receipt, review, complaint resolution and offline list.

## Latency measurements
Use a controlled staging dataset. Measure multiple calls for each endpoint, report sample size, median/p95, network location, payload size, cold/warm serverless behaviour and load. The local test-run durations are NOT production response-time results. Do not use live booking/payment mutations merely to gather paper measurements.

## Paper and permissions
Write a research question and evaluate it, e.g. task completion/errors before and after the guided booking journey. Obtain genuine participant consent for any usability study. Do not fabricate field surveys or claim physical field validation from sample accounts. Ask the team/supervisor to confirm code-sharing rights and licence; a public GitHub URL alone is not permission for every dataset/photo. Do not include passwords, reset codes, tokens, phone numbers or exact farm coordinates in screenshots/paper data.
