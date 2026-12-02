# Start here

This ZIP contains complete replacement files for the first FarmConnect booking/GPS/security milestone, prepared from GitHub main commit 3b7bbd3.

1. Read `changes/docs/COVERAGE.md` — this is not every requested roadmap feature.
2. Read `changes/docs/INSTALL_WINDOWS.md` before applying database changes.
3. Back up code and Neon. Copy the contents of `changes/` into your existing FarmConnect folder, preserving paths.
4. Run the 5 SQL migrations in order on a development database, then on Neon before deploying the new backend.
5. Run `npm ci` in backend and frontend; run backend `npm test`.
6. Configure Google Maps key/signing for the native build, and SMTP for email recovery.
7. Test locally/staging, deploy backend, then rebuild your APK.

`farmconnect.patch` is an alternative to copying files. From the project root, `git apply --check <path-to-patch>` must succeed before `git apply`. Do not apply the patch AND copy replacement files twice. The patch assumes the supplied base commit; resolve differences if you have later local edits.

The package does not contain your database, passwords, node_modules, a completed APK or invented research results. Existing `.env` files must remain local. Do not paste credentials into chat.
