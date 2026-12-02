# Reviewer scope and release coverage

This is an implementation package for the booking/location/security milestone. It is NOT a claim that every item in the research/product roadmap is complete.

| Request | In this code package | Still required |
|---|---|---|
| Booking resets after work started | DB forward-transition guard, revision-aware UI merge, no-store live responses, explicit current-stage label | Reproduce original device issue and verify this build; historical trigger inspection if it persists |
| Hashing/JWT/registration | Preserved, new password policy, persistent auth rate limits, DB-backed token revocation and current role checks | Production configuration/security review |
| Password reset | Email-code flow, hashed expiring single-use token, reset screen | SMTP credentials and actual delivery test |
| All screens live | Existing live services preserved; source search found no mock/dummy/localhost service URLs; cached list explicitly labelled | End-to-end device audit |
| No double booking | Inclusive overlap check at request and acceptance; acceptance serializes on shared equipment lock | Multi-connection PostgreSQL concurrency test in staging; pending requests may coexist until one is accepted |
| GPS / Google Maps | Foreground GPS, selected pin, saved coordinates, nearby radius, district filter, marker map, directions | Google key/signing setup and physical Android/iOS testing |
| Cash/UPI and history | Existing manual recording preserved; protected shareable text receipt, equipment/rate snapshot for new bookings | PDF/tax invoices or automatic gateway verification are not implemented |
| Notifications | Reproducible database notification trigger and existing in-app inbox | Background push/SMS/WhatsApp delivery NOT implemented in this milestone |
| Equipment details | Model, HP, operator, state/district/pin, existing image URL and per-acre/day | Camera/gallery upload, multiple photos and hourly time-slot billing NOT implemented |
| Ratings/reviews | Existing one-time booking feedback preserved; live aggregate rating/count shown | Public review-list page/moderation |
| Provider verification | Admin-only manual flag with audit trail and provider badge | Team verification criteria and actual review |
| Complaint/cancellation | Submit/read own complaint; admin resolution; pending cancellation policy shown | After-acceptance cancellation/refund rules need a product decision; no automated refunds |
| Languages/accessibility | Existing i18n preserved | Full Marathi/Hindi translation of all new/existing strings and accessibility testing NOT complete |
| Low bandwidth/offline | Equipment list cache with stale notice; manual location alternative | Image optimization, pagination, cache expiry and more extensive offline support |
| Admin dashboard | Counts, provider verification, complaints and audit | Full user/equipment moderation and reports |
| API docs/tests/logging | Endpoint guide, automated workflow/database/API tests, safe production errors | Production monitoring/alerts and load testing |
| Privacy/consent | GPS permission prompt and farm-sharing explanation | Full reviewed privacy policy, consent record and deletion workflow NOT complete |
| Research evidence | Architecture/ER outline, endpoint list, actual test methodology, inventory queries | Real screenshots, field study, production latency measurements, code-sharing permission and paper |

External credentials do not explain every missing feature: the rows explicitly marked NOT implemented still require code. Do not tell the reviewer all priorities are finished. Preserve this checklist for the next milestone.
