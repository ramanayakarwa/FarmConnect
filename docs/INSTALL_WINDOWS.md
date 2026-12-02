# FarmConnect booking + GPS release — install guide

This package was prepared against GitHub main commit `3b7bbd3`. It contains source changes, not an APK and not an already-deployed backend. Keep your current green/brown UI. See COVERAGE.md for exactly which reviewer items this release implements and which remain.

## 1. Back up first

In PowerShell:

```powershell
cd C:\Users\Parigannu\Desktop\FarmConnect
git status
git switch -c fixes/booking-gps
```

If you have uncommitted work, save it before copying the files. The ZIP contains `changes/backend`, `changes/frontend` and `changes/docs`. Copy the CONTENTS of `changes` into your FarmConnect folder, preserving paths and replacing matching files. These are complete files, not snippets. Do not replace your `.env`. A diff is also included for review.

Back up Neon using pgAdmin Backup before migrations. Run migrations on a development database first. These migrations add columns/tables and guard triggers; they do not delete users, equipment or bookings and do not reconstruct old financial records.

## 2. Database migrations — required BEFORE backend deployment

Open pgAdmin → **FarmConnect-Neon → neondb → Query Tool**. Confirm the database name at the top. Open and execute each complete SQL file in this order:

1. `backend/migrations/001_booking_location.sql`
2. `backend/migrations/002_complaints.sql`
3. `backend/migrations/003_admin.sql`
4. `backend/migrations/004_notifications.sql`
5. `backend/migrations/005_receipt_snapshot.sql`

Do not run seed.sql against your existing hosted database. It is not a migration.

`001` supports the old schema in GitHub and the expanded schema previously applied manually. It preserves existing totals, dates and status. Unknown historical statuses remain for review; the check is NOT VALID so it does not rewrite history. It synchronizes status/service_status on future updates. Run the historical-overlap query in RESEARCH.md and resolve any conflicts manually before real bookings.

An older custom database trigger that resets booking status must be inspected separately. This migration rejects backward transitions instead of silently accepting them. Do not disable the guard to hide errors.

For a brand-new development database only: run backend/src/database/schema.sql first, then these migrations. Use registration to create test accounts; do not invent research data.

## 3. Install dependencies and run tests

```powershell
cd C:\Users\Parigannu\Desktop\FarmConnect\backend
npm ci
npm test
cd ..\frontend
npm ci
npx expo start -c
```

The updated package-lock.json files include map/location and mail packages. No global installations are required. If a native module is missing in your existing installed development app, rebuild it; restarting Metro cannot add native modules to an old binary.

## 4. Google Maps and GPS

**Android map setup:**

- Open your Google Cloud project and enable Maps SDK for Android. Complete any billing setup required by Google for the chosen services; configure quotas/budget alerts according to your account.
- Create an Android-restricted API key. Restrict it to package `com.ramanayakarwa.farmconnect` and the SHA-1 of the keystore used for your APK. Preview and Play Store signing certificates can differ.
- Add `GOOGLE_MAPS_ANDROID_API_KEY` in the Expo project's environment used by the preview build. Also put it in frontend/.env for local native builds if needed. Never paste the key into chat.
- app.config.js reads the key and configures react-native-maps. This native key ships in the app; restrictions are its protection, not obscuring it.
- Set `EXPO_PUBLIC_API_URL=https://farmconnect-backend-gamma.vercel.app/api` for your production build. No localhost URL.
- Rebuild with `npx eas-cli@latest build --platform android --profile preview`.

iPhone defaults to Apple Maps for the embedded map and opens Google Maps app/browser for directions. To use the Google renderer inside a rebuilt iOS app, configure a bundle identifier, an iOS-restricted key as `GOOGLE_MAPS_IOS_API_KEY`, and `EXPO_PUBLIC_GOOGLE_MAPS_IOS=true`. TestFlight still requires your own Apple developer provisioning. This package does not create an Apple membership.

GPS requests foreground permission only when the user taps **Use my current GPS location**. No background tracking. Test outdoors, denied permission, GPS off, timeout, manual pin, and a farm different from the phone location.

**Existing equipment has no invented coordinates.** Log in as each provider → Edit Equipment → district/state → Equipment map pin → select or use GPS → Confirm pin → Save. Then the farmer can select a search location/radius. Listings without pins remain available in the normal list/district search but are excluded from nearby results.

## 5. Password-reset email

Add these to the BACKEND environment (Vercel Production, and local backend/.env for local tests):

```dotenv
SMTP_HOST=your-mail-provider-host
SMTP_PORT=587
SMTP_USER=your-smtp-user
SMTP_PASSWORD=your-smtp-password
SMTP_FROM=your-verified-sender-address
```

Keep existing DB_* settings, NODE_ENV=production and JWT_SECRET. Use your email provider's SMTP credentials and verified sender. Port 465 uses TLS; port 587 uses STARTTLS. Recovery returns a configuration message if SMTP_HOST/SMTP_FROM are missing. It never returns reset codes in API responses. Check server logs for `password_reset_delivery_failed` if delivery fails.

The farmer/provider enters their email, copies the 48-character code from email, then sets a new password. Codes expire after 15 minutes and can be used once. Reset invalidates existing tokens on all devices. Registration/reset requires at least 8 characters (existing passwords continue to log in until changed).

## 6. Optional administrator

Admin access is separate from farmer/provider roles and cannot be granted through registration. To give an existing trusted account admin access, replace the placeholder and execute in your database:

```sql
UPDATE users SET is_admin=true
WHERE email='YOUR_EXISTING_ADMIN_EMAIL'
RETURNING id,email,is_admin;
```

Log out and log back in. Profile → Open admin dashboard. It shows counts, latest 100 providers and complaints, manual verification and complaint resolution. Verification means your team has reviewed the provider; the code does not perform identity checks automatically. The API checks the current DB flag on every call, and records admin actions.

## 7. Deploy only after local checks

```powershell
cd C:\Users\Parigannu\Desktop\FarmConnect
git diff --stat
git diff --check
git add backend frontend docs
git commit -m "Fix booking reservations and add GPS maps and account recovery"
git push -u origin fixes/booking-gps
```

Review/merge into main when ready for production. Your Vercel production branch is main, so pushing a development branch alone will not replace production. Once migrations and env settings are ready, deploy main. Rebuild the APK after the backend is live. Changing Vercel alone does not update the mobile app.

## 8. Acceptance checklist on the actual APK

- Farmer and provider login; valid/wrong credentials; password reset email and one-time code; expired session.
- Provider saves correct district/pin; farmer finds it nearby and in district search.
- Directions to equipment and booked farm resolve to the right pin; permission denial has manual fallback.
- Two farmers request overlapping dates: only one request can be accepted. Same start/end boundary is overlapping; next day is free.
- Work Started → Completed → Payment Received → Feedback. Refresh/reopen at each stage; never returns to Accepted.
- Receipt available only after completed+paid; share works.
- Complaint visible to its author and admin; admin resolution reflected after refresh.
- Historical records are preserved; old missing amounts need manual review, not automatic invented prices.
- Offline list is visibly marked stale; booking rechecks live details.
- No extra provider data or farm coordinates are visible to unrelated accounts.

Sources: https://docs.expo.dev/versions/latest/sdk/location/ ; https://docs.expo.dev/versions/latest/sdk/map-view/ ; https://developers.google.com/maps/documentation/urls/get-started
