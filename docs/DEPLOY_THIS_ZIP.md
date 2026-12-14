# FarmConnect setup on Windows

This archive contains the complete backend and frontend. It uses GitHub revision `e6d46a50` with the release features. The private environment file, Git history and installed dependencies are excluded.

## 1. Prepare a Neon test branch

Make a development branch of your current Neon database. Use its SQL editor. If the branch already has migrations 001 through 005, execute **backend/migrations/006_release.sql**. For a completely empty database, execute **backend/src/database/schema.sql**, then **all six files** in backend/migrations in numerical order. Keep the existing users, bookings and totals. The seed file is only example data.

If you previously added a custom check constraint that allows only per_day and per_acre, inspect it in Neon and extend that particular constraint to include per_hour. The shipped schema has no such restriction. Check a new hourly listing on the test branch before upgrading the main branch.

## 2. Start the API

Open PowerShell in the extracted FarmConnect directory.

```powershell
cd backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm test
```

Copy environment values into the local .env. Use your Neon development branch connection string in DATABASE_URL, or the DB_HOST, DB_PORT, DB_USER, DB_NAME and DB_PASSWORD settings. For a remote database use TLS. Set JWT_SECRET to a long random secret. Your existing Vercel environment is configured separately. Keep the same production JWT_SECRET when preserving existing sessions.

For Brevo, retain your verified SMTP_FROM and existing SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASSWORD. SMTP_PASSWORD is your SMTP key. For new configuration the template uses smtp-relay.brevo.com on port 587. A successful password-reset API response intentionally does not identify whether an email is registered. Test with a known account and check Brevo's transactional email log.

```powershell
npm start
```

Open http://localhost:5000/api/health. The endpoint checks the API process. A successful equipment search also checks the database.

## 3. Start the app

Open a second PowerShell in the extracted FarmConnect directory.

```powershell
cd frontend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

For a preview of the deployed backend, set EXPO_PUBLIC_API_URL to your Vercel **deployment domain** ending in /api. The example URL comes from the original app. Verify the domain in your project's Vercel settings. A Vercel dashboard or Neon console link is not an API URL.

For local web testing use http://localhost:5000/api. For a physical phone on the same Wi-Fi, replace localhost with the laptop's IPv4 address from ipconfig. Restart Expo when changing the environment.

```powershell
npx expo start --clear
```

Press W for the browser. For installed native builds configure EXPO_PUBLIC_API_URL in the EAS build environment too. Existing APKs need rebuilding to include the new photo, secure-storage and notification modules.

## 4. Connect phone alerts

FarmConnect uses push for external booking alerts. Brevo continues to handle password-reset email. The existing in-app inbox works independently. Enable the account's in-app notifications to generate events, then use Profile → Enable phone alerts on the installed device.

* Android uses the existing package com.ramanayakarwa.farmconnect. Configure FCM credentials in your Expo/EAS project. Set GOOGLE_SERVICES_JSON to the path of the matching google-services.json (or an EAS file environment variable).
* For iOS, configure your own bundle identifier and Apple push credentials in EAS. Build and install the app on the device.
* Set a strong CRON_SECRET in the backend environment. If your Expo project requires push access tokens, set EXPO_ACCESS_TOKEN on the backend.
* The included GitHub workflow calls the worker approximately every five minutes when enabled. In repository Settings → Secrets and variables → Actions, set variable FARMCONNECT_PUSH_ENABLED to true and FARMCONNECT_PUSH_JOB_URL to the full deployed URL ending in /api/jobs/push. Set secret FARMCONNECT_CRON_SECRET to the same value as the backend CRON_SECRET. Include .github/workflows/booking-alerts.yml when copying the ZIP to your repository. GitHub scheduling may delay alerts. You can run the workflow manually to check delivery.
* Test with two accounts. Close the farmer app, accept its booking as the provider, and check both the farmer phone and the in-app inbox. The worker checks Expo receipts later and removes invalid devices.

[Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/) · [Expo delivery and receipts](https://docs.expo.dev/push-notifications/sending-notifications/)

## 5. Publish with your existing Vercel project

Copy the release files into a separate Git branch or checkout. Preserve private .env settings. Use backend as the Vercel project root. Apply the database migration before deploying the API. Point a preview frontend at the preview API, complete the checks below, then deploy the same versions to production. Set PUBLIC_API_ORIGIN to your API's HTTPS origin without /api if your proxy generates incorrect photo links.

## 6. Check the release

1. Register farmer and provider accounts. Read the privacy notice. Log out and log back in. Existing accounts see the notice on first use of the updated app.
2. Request reset email for one account. Use the code once, verify the new password and confirm that the old session expires.
3. Add a tractor with a photo, model, HP, operator choice, district and an hourly rate of ₹200. Choose a small JPEG. Search from the farmer account with GPS denied.
4. Request 09:00–10:30 on a future date. The amount should be ₹300. The provider can accept or reject requests. Overlapping requests may remain pending, but just one overlapping time slot can be accepted. Adjacent hourly rentals are allowed. Per-day and per-acre rentals reserve each selected calendar day.
5. Complete the service, manually record cash or UPI received, share a receipt, leave a rating and comment, and open a complaint. Check the provider badge and complaint queue from a trusted admin account. Admin setup is documented in docs/INSTALL_WINDOWS.md.
6. Select Hindi or Marathi. Try district search, a booking and a receipt. Equipment descriptions, user reviews and some server messages retain their original language.
7. Load a listing before disconnecting. The search cache expires after seven days. Use the cached listing to open a draft. Save the dates, time, area and payment choice. Enter the farm address and pin when ready to submit. Booking confirmation and payment records require the server.
8. Use a separate, disposable PostgreSQL database for the optional multi-connection test. In PowerShell set $env:FARMCONNECT_TEST_DATABASE_URL to its connection string and run npm test in backend. The test creates and removes a uniquely named schema.

## Product decisions in this release

* Providers manually record receipt of cash, UPI or bank transfer after completion. The shared receipt shows that record. This version does not process funds.
* Farmers can cancel while pending without an automatic fee. After acceptance, use the booking complaint and administrator resolution. Refunds require an offline arrangement. Each new booking stores this policy version.
* Listings have one primary photo. The picker compresses images and the server accepts a bounded JPEG; HTTPS image URLs and earlier sample photos remain supported. Photo bytes are stored in the same Neon transaction as the listing. Large images may need resizing before selection.
* Hourly bookings use one calendar date and Indian local time. Past slots are refused. Closed bookings keep their original totals.
* The account privacy notice is a description of this implementation. Before public release, supply your operator's contact details, retention periods and actual support process. No legal review is implied.

See docs/API.md for endpoint details. Earlier milestone reports in the docs directory describe the previous package.
