# FarmConnect release

Start with [the Windows and deployment guide](docs/DEPLOY_THIS_ZIP.md). It covers the Neon migration, Brevo, Vercel, phone notifications, tests and offline behaviour.

# FarmConnect – Full Stack Equipment Rental Platform MVP

FarmConnect is an agricultural equipment rental platform built using **React Native (Expo)**, **Node.js (Express)**, and **PostgreSQL**.

---

## Testing the integrated release

Based on feature/farmconnect-completion at e6d46a50. The app requires EXPO_PUBLIC_API_URL ending in /api. Use a preview API and a separate database branch. Register test accounts for both roles. Do not load seed data into an existing database.

Run npm ci and npm test in backend. The concurrent approval test needs FARMCONNECT_TEST_DATABASE_URL pointing to a disposable PostgreSQL database. Run node --test test/bookingMerge.test.mjs in frontend with Node 24 to exercise refresh handling.

The older COVERAGE and TEST_RESULTS documents describe earlier milestones. See docs/INTEGRATION.md for current checks.
