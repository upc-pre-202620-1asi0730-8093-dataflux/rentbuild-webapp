# RentBuild local integration — 27 November 2026

This update preserves Vue, JavaScript, PrimeVue, Pinia and the existing RentBuild domain modules. It adapts the new notification, verification, test checkout and geographic lookup behavior from the supplied Angular project, using the actual RentBuild .NET API.

## Notifications

The header bell composes six private API inboxes. It sorts by occurrence, shows the unread count, refreshes every 30 seconds and supports manual refresh and read acknowledgement. Source/ID composite keys prevent collisions. Partial source failures retain already loaded notifications. Identity/language changes cancel stale requests and clear private items. The responsive panel supports keyboard Escape and focus restoration.

Each inbox loads up to 500 recent notifications. The counter represents the unread items in those loaded inboxes, rather than an unbounded all-history count.

## Verification and password reset

/iam/verify-email supports resending a link or consuming a token with the registration password. Tokens are single-use and expire server-side. /iam/reset-password completes the existing recovery flow with the actual backend. Passwords/tokens are sent in POST bodies and never saved by these pages. Provider credentials are not browser configuration.

## Stripe test checkout

The plans page reads public capability flags. When Stripe is enabled, a new subscription starts backend checkout and navigates only to the HTTPS checkout.stripe.com origin. On return it asks the backend to reconcile payment. No browser flag can activate a subscription. Failed requests show retry/status feedback. Existing academic plan changes retain the project's existing behavior; they do not implement production proration.

## Address lookup

The active-rentals page can look up a reference address through the backend. The result links to Google Maps. There is no GPS tracking or new location storage. The backend checks rental participation before using the server key.

## Local commands

Create `.env.local` from `.env.example`, start the platform at port 5080, then run `npm ci` and `npm run dev`. For static hosting, set `VITE_USE_FAKE_API=false` and `VITE_API_BASE_URL=https://YOUR_API_HOST/api/v1` before running `npm run build`. Publish `dist/` and route SPA paths such as `/iam/sign-in` to `index.html`. Set the webapp's origin in the backend's `WEBAPP_PUBLIC_URL` so the API accepts browser requests and generates the correct links.

- npm test: domain/store/transport unit tests.
- npm run test:e2e: existing Fake API regression workflows.
- npm run test:real: actual website/Vue/.NET/SMTP notification workflows.
- npm run test:external: actual Vue/.NET with local SMTP, Stripe and Maps contract servers.

Set PLAYWRIGHT_CHANNEL=chrome for installed Chrome. Build the adjacent rentbuild-platform first. Set DOTNET_EXE if dotnet is outside PATH. The .NET-backed test suites use isolated SQLite files and localhost providers. They do not send external mail, charge cards, or contact Google.

The old website demo tests are retained separately in that repository; its default suite now checks the real webapp-link behavior. See the delivery's CAMBIOS.md and each repository's uncommitted file list for the exact files. Manual commit suggestions are supplied separately; none were executed.
