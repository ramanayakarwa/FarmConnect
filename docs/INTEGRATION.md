# FarmConnect integration | 14 December 2026

Base commit e6d46a50 on feature/farmconnect-completion. The source archive and the Git patch represent the same changes. Use one method only. Keep private .env files outside shared archives.

## Verification

Node 24.24.0 on Linux. The backend suite passed 7/7 with an isolated PostgreSQL database for concurrent approvals. The three frontend booking merge tests passed. Expo exported an Android JavaScript bundle with a local API placeholder. Rebuild against your preview URL for device testing.

| Check | Observed locally |
|---|---|
| Two simultaneous provider approvals for overlapping hourly requests | One accepted, one conflict. An adjacent time slot succeeded. |
| Delayed Accepted response after Work Started | Stage preserved with and without a revision number |
| Completion, payment and review | Progress preserved after stale refresh. Unauthorized and duplicate actions rejected in workflow tests. |
| Reset email | Simulated SMTP. A used reset code was rejected. |
| Database setup | Repeat migrations and overlap checks passed |

## Preview checklist

1. Follow DEPLOY_THIS_ZIP.md on a separate Neon branch. Verify migrations 001–005 before 006. Use Vercel preview variables pointing at that branch. Keep the production database unchanged.
2. Register a test farmer and provider. Verify Brevo delivery using a controlled mailbox. Search by district, add a photo and request an hourly booking.
3. Accept, mark on the way, mark arrived and start work. Refresh twice, close and reopen the app and compare both accounts. Complete work. Simulate payment only in the isolated test environment, confirm the receipt and submit one review.
4. Test notifications on an installed build. Check GPS, language coverage and cached browsing in airplane mode. Review cancellation terms and consent text before deployment.
5. Record device, build, anonymized screenshots, actual sample counts and response time measurements. Local checks are not evidence of production latency or field adoption.

Remaining limitations include untranslated text, limited offline browsing, manual payment confirmation and no automatic refunds. Production deployment, real delivery, field surveys and approval for publishing project materials remain unverified.
