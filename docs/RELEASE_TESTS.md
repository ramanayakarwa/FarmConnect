# Release verification

Tested with Node 24, local disposable databases and the complete application source.

| Check | Result |
|---|---|
| Backend suite with the optional PostgreSQL concurrency test enabled | 7 tests passed, 0 skipped |
| Concurrent API approvals from separate PostgreSQL connections | One accepted, one HTTP 409; a subsequent adjacent hourly booking succeeded |
| Hourly bill | A 90-minute booking at ₹200/hour saved a total of ₹300 |
| Password reset | A simulated SMTP mailbox received the reset code; it worked once, revoked the previous session and allowed login with the new password |
| Database migrations | The test schema and all six migrations were applied; repeat-migration test passed |
| Equipment API | JPEG upload/retrieval, model and rate data, district/radius filtering, text search and pagination assertions passed |
| Consent, reviews, receipts and admin | Consent version checked, authenticated access and receipt eligibility enforced, review aggregate updated and admin resolved the test complaint |
| Push queue | Test notification queued, protected worker sent it to a simulated Expo endpoint and recorded a ticket; deregistration succeeded |
| Frontend dependencies and exports | Clean npm installation succeeded; Android, iOS and web production JavaScript bundles exported |
| Web browser | Logged in as a farmer, opened a live equipment listing and submitted an hourly booking, then logged in separately as its provider and accepted the request through the interface |

Local tests do not establish delivery to a real Brevo mailbox or to an installed Android/iOS app. The provided account dashboards were not used to deploy, send messages, change account settings or modify production data. Follow the checks in DEPLOY_THIS_ZIP.md against your preview environment. Some English validation messages and dynamic labels remain in the regional-language interface.
