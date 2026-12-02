# FarmConnect booking progress fix

## What changed

- Booking list merging now protects service progress from stale polling/API responses.
- The database `revision` is used when both responses contain it.
- A workflow-order fallback protects deployments that do not yet return `revision`.
- Payment receipt and farmer feedback are also treated as one-way milestones.
- The booking screen now uses the same safe merge when applying an update response, and compares booking IDs consistently as strings.

## Expected provider flow

1. Accept Request
2. Mark On the Way
3. Mark Arrived
4. Start Work
5. Complete Work
6. Confirm Payment Received (after the provider actually receives payment)

The farmer can submit feedback only after the provider records payment received.

## Test on the app

Use two test accounts: one Provider and one Farmer. Use a test equipment listing and a future booking date.

1. Start the backend and Expo app using your existing development setup.
2. Log in as Farmer and create one booking.
3. Log out and log in as Provider. Open Booking Requests / My Bookings.
4. Accept the booking.
5. Tap each action in order: Mark On the Way, Mark Arrived, Start Work, Complete Work. Confirm each prompt.
6. After each action, wait for the list to refresh. The timeline must stay at the latest stage; it must never return to Accepted.
7. As Provider, tap Confirm Payment Received only after arranging the actual cash/UPI/bank-transfer payment. Confirm the prompt.
8. Log out and log in as Farmer. The booking should show Work Completed and Payment Received, then allow a 1–5 star rating and optional feedback.
9. Submit feedback, refresh the screen, and confirm that the feedback remains visible and cannot be submitted twice.

## Important deployment note

This change is in the frontend. It must be included in the Expo app build/update that you are testing. It does not require a database migration. The backend's existing workflow already supports `work_started -> completed`, provider payment confirmation after completion, and farmer feedback after payment.

Do not test by changing production bookings or recording a payment that was not actually received. Use test accounts and a test booking.
