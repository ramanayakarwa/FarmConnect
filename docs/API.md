# API guide

Base: `/api`. JSON envelopes use `success`, and normally `data`. Errors return `success:false,message`. Protected routes use `Authorization: Bearer <token>`. Backend env stores JWT_SECRET and database/mail credentials. Monetary quotes are calculated by the server.

| Method/path | Access | Purpose |
|---|---|---|
| POST /auth/register | Public, rate-limited | name,email,phone,password,privacy_version,role farmer/provider |
| POST /auth/login | Public, rate-limited | email,password; returns token/user |
| POST /auth/forgot-password | Public, rate-limited | email; generic response, email code |
| POST /auth/reset-password | Public, rate-limited | token,password,email; revokes sessions |
| PUT /auth/profile | Authenticated | name,email,phone |
| GET /equipment | Public | category,location,district,minPrice,maxPrice,availability,latitude,longitude,radius_km |
| GET /equipment/:id | Public | Equipment, provider and aggregate review details |
| POST /equipment | Provider | Existing equipment fields plus latitude,longitude,district,state,model,horsepower,operator_included |
| PUT /equipment/:id | Owning provider | Edit details/availability; coordinates supplied together or both null |
| DELETE /equipment/:id | Owning provider | Retires by availability=false; preserves history |
| POST /bookings | Farmer | equipment_id,start_date,end_date,land_size,farm_location,farm_latitude,farm_longitude,payment_method,payment_timing=pay_later |
| GET /bookings | Authenticated | Own bookings / bookings for own equipment |
| GET /bookings/:id | Booking participant | Saved booking |
| PUT /bookings/:id | Booking participant | One status/payment/feedback action per request |
| DELETE /bookings/:id | Owning farmer | Existing pending-only delete endpoint; prefer cancellation UI |
| GET /bookings/:id/receipt | Booking participant | Completed+paid manual payment receipt |
| GET /bookings/:id/complaints | Booking participant | Own complaints for this booking |
| POST /bookings/:id/complaints | Booking participant | description, 10–2000 characters |
| GET /notifications | Authenticated | Own latest 100 notifications |
| PUT /notifications/read | Authenticated | Mark own notifications read |
| PUT /notifications/preferences | Authenticated | enabled boolean |
| GET /admin | DB is_admin=true | Counts, latest providers/complaints |
| PUT /admin/providers/:id | Admin | verified boolean |
| PUT /admin/complaints/:id | Admin | status open/reviewing/resolved and resolution |
| GET /health | Public | Process health, not DB readiness |

Also preserved: provider dashboard/equipment/bookings routes in backend/src/routes/provider.js.

Example nearby query: `/api/equipment?availability=true&latitude=20&longitude=73.8&radius_km=25&district=Nashik`. Distance is approximate great-circle distance, not road travel distance. No coordinates means normal list; nearby queries exclude listings without coordinates. Home currently downloads its result list and filters district locally.

Booking transition: pending→accepted/rejected; accepted→on_the_way→arrived→work_started→completed. Farmer may cancel pending. Provider confirms paid only after completion. Farmer submits feedback only after completed+paid. `status` is canonical; `service_status` mirrors it. `revision` increases on every DB update.

Dates are YYYY-MM-DD calendar strings. Pending requests do not reserve; accepted and later service states reserve the inclusive interval. Completed records still occupy their booked dates for historical consistency. An early finish does not automatically release future dates.

## December release additions

| Method and path under /api | Input and behavior |
|---|---|
| POST /auth/register | Requires privacy_version set to 2026-12-v1 alongside the existing account fields. |
| POST /privacy | Bearer token and JSON version. Records consent for an existing account. |
| GET /equipment | q, district, limit (1–100) and offset; pages include has_more. Unpaginated callers retain the previous response. |
| POST /equipment or PUT /equipment/:id | pricing_type accepts per_hour. image accepts an HTTPS URL or a small data:image/jpeg;base64 payload. |
| GET /equipment/:id | Includes up to 30 recent reviews plus aggregate count and rating. |
| POST /bookings | Per-hour requests include start_time and end_time in HH:MM IST, with matching start_date and end_date. Other units omit time fields. |
| GET /bookings/:id/receipt | Includes stored rate and time slot, when available. |
| PUT /push/device | Bearer token and JSON containing token (Expo token) and enabled (boolean). |
| GET /jobs/push | Worker only. Authorization header contains Bearer followed by CRON_SECRET. Claims a batch, delivers generic alerts and checks past tickets. |

Responses include X-Request-ID. Use it to locate a failed request without logging passwords, query coordinates or request bodies.
