# What the client has to provide

Everything on this page needs the client's decision, documents or accounts. Nothing here is
blocked on engineering: each item is either a value only the client can give, a legal text only
the client (or their lawyer) can approve, or an account only the client can open. This file grows
as the build moves; it is the source for the handover PDF.

## Legal and policy texts

| # | Item | Why it is the client's | What exists today |
|---|------|------------------------|-------------------|
| 1 | Terms of Service | A contract only the business can agree to | Page built, draft wording in `src/content/legal.js`, standing "placeholder" notice on the page |
| 2 | Privacy Policy | States what the business does with data, and names its grievance officer | Page built, draft wording, same notice |
| 3 | Refund and Cancellation Policy | Sets the commercial promise: what is refundable, when, how long | Page built (`/refund-policy`), draft wording, same notice |
| 4 | Returns Policy | Sets who pays return freight and what counts as a return | Page built (`/returns`), draft wording in `src/content/policies.js` |
| 5 | Shipping and Delivery Policy | Sets any platform-wide delivery window and freight terms | Page built (`/shipping`), draft wording |
| 6 | Cookie Policy | Must match what the business actually stores | Page built (`/cookies`), draft wording that matches the current build: one session cookie, cart/wishlist in local storage, no tracking |
| 7 | Grievance Officer page | India requires a named officer with contact details | Page built (`/grievance`) with no person named on purpose: inventing one would send complaints nowhere |
| 8 | Registered legal name and GSTIN | Appear on invoices and tax lines | Unset. The API refuses to issue a GST invoice until they exist |

## Money and commercial terms

| # | Item | Why it is the client's | What exists today |
|---|------|------------------------|-------------------|
| 9 | Commission percentage | The platform's own price | Unset on purpose; the code stores null and refuses to compute a payout rather than guessing |
| 10 | Payout hold period | Business decision that sellers ask about before listing | Unset; same refusal |
| 11 | Razorpay live keys and KYC | Only the business can complete gateway onboarding | Payments run in test mode (`order_test_...`), proven on the live API |
| 12 | Payout bank account | Verified by the platform team, not editable by the seller | The seller settings page is read-only and says so |
| 13 | Return freight and refund timelines | Commercial terms | Not fixed anywhere in the build |

## Operations

| # | Item | Why it is the client's | What exists today |
|---|------|------------------------|-------------------|
| 14 | Who owns the admin desk | A named person and an account for KYC, disputes, seller approval | Admin portal exists; no owner appointed |
| 15 | KYC process and turnaround | What the client accepts as verification | Manual admin review queue; GSTIN checksum is automatic, the decision is human |
| 16 | Backup schedule | Belongs to the host the client pays for | Daily dump script is ready (`server/scripts/backup-db.mjs`, fails loudly, prunes old copies) and a restore has been tested: 22 tables restored with row counts matching production. What is missing is the schedule and an off-host copy |
| 17 | Error monitoring account | Sentry/Rollbar need the client's account | None. Request ids and JSON logs only |
| 18 | Domain and DNS | Fixes the contact addresses and same-domain cookies | Site runs on a github.io URL today |
| 19 | Hosting plan | Free tiers sleep and cap storage | API on Render, database on Neon |
| 20 | Email sending identity | Mail currently goes through a project-owned Brevo account | SMTP is configured and sending |
| 21 | Product photos for the first real lots | Only the seller has the goods | Demo listings now carry licence-safe category photos; real listings need real photos |

### Backup schedule: the three options, and why it is the client's call

The script and the restore are done. Where the nightly run lives is a hosting and payment
decision, because each option needs something only the client can provide:

| Option | What it needs | What it costs | What you get |
|--------|---------------|---------------|--------------|
| (a) Render cron job | A card on the Render account, and per-second billing enabled | Render's cron usage, billed per second | The dump runs next to the API and writes to a Render disk; nothing else to own |
| (b) GitHub Actions + a private backup repository | Two secrets in the client's own GitHub: the database URL and a token for the backup repo | Free minutes for a private repo at this size | Dumps land in a repository the client owns, with history and off-host copies by default |
| (c) Neon point-in-time restore only | No new account, but the retention window and paid tier decide how far back you can go | Neon's paid plan for scheduled snapshots | No files to manage, but a six-hour window on the current tier is short for a weekly-volume marketplace |

Recommendation to put to the client: (b), with (c) as the second line of defence. (b) is free at
this size, keeps the copies outside both the API host and the database host, and the secrets live
in the client's own accounts. Whichever is chosen, the schedule must run under the client's
account, not ours, so it survives the handover.

## How the site answers a missing URL (Render)

Unknown URLs answer with a real HTTP 404 and the branded page in `public/404.html`. That works
because two things are in place, and both need to survive any move:

1. The build writes a copy of the app shell into a folder per top-level route (`marketplace/index.html`,
   `admin/index.html`, and so on, listed in `vite.config.js`). The host serves a file when one exists,
   so every real route is a 200 without a catch-all.
2. The Render static site (`srv-dcr2hdmi0phs73c8veh0`) has no `/*` rewrite. Its Redirects/Rewrites
   page holds nine wildcard rules, one per route family that has a second path segment
   (`/marketplace/*`, `/sellers/*`, `/orders/*`, `/offers/*`, `/inventory/*`, `/buyer-matching/*`,
   `/analytics/*`, `/dashboard/*`, `/admin/*`), each rewriting to `/index.html` with status 200.

Add a new top-level route in the app and it needs a line in `SPA_ROUTES` in `vite.config.js`. Add a
new route family with a second segment and it also needs one rule on that Render page. Render ignores
a `public/_redirects` file, so routing changes belong in the dashboard, not in the repo.

## Not built because it needs a decision first

| # | Item | Decision needed |
|---|------|-----------------|
| 22 | SMS / OTP | No SMS provider is wired. Decide whether delivery OTPs are part of the product |
| 23 | Automated KYC vendor | Today a person reviews documents |
| 24 | GST invoice format | Needs the legal name, GSTIN and invoice numbering the client's accountant uses |

Invoice numbering: invoices run `D2D/<financial year>/<sequence>`, from a counter that
increments inside the order's own transaction, so two orders created at the same moment cannot
take the same number. Numbers are never reused or reissued, and the series is clean: the demo
invoice is `D2D/2026-27/0018` and the next order takes `0019`. A missing number would mean an
order was withdrawn, and the desk keeps that order in its records rather than deleting the row.
If the client's accountant needs a different series (prefix, financial-year cutover, or a
per-state series), that is row 24 and it changes the generator, not the data.

URL form: every internal link and every canonical tag uses the form without a trailing slash
(`/terms`, `/marketplace`). The static host answers both `/terms` and `/terms/` with 200, so it
is worth adding one 301 from the slashed form to the unslashed one in the host's redirect rules
(Render dashboard, not the repo) to keep a single URL per page for search engines.

| 25 | Back-in-stock email alerts | A sold-out listing now says so and points at the RFQ, which reaches the seller. Automatic "email me when it is back" needs a transactional mail provider (row 20) and a stock watcher; nothing was faked in the meantime |
| 30 | Edge WAF answers with HTML, not JSON | Render serves onrender.com through its own Cloudflare zone, whose managed rules answer SQLi-shaped query strings (for example `' OR 1=1--`) with a 403 HTML page. Ordinary quotes and semicolons pass, and the same string in a JSON request body reaches the app, which returns its own JSON 400. The rule is not in the client's Cloudflare account, so it cannot be customised there. Durable fix: point the client's own domain at Render behind their Cloudflare proxy, then set a custom JSON 403 and a skip rule for API paths. Accepted for now. |
| 29 | Public domain | The site runs on a github.io URL today and is moving to its own host. The domain fixes the sitemap's absolute URLs, canonical links and every link inside transactional mail (the API builds those from CLIENT_URL) |
| 28 | Razorpay merchant account (PAN and business details) | Test keys are free, need no card and are already wired; live keys need the merchant account, which needs the client's PAN and business details |
| 27 | What "verified" means on a badge | Today the badge says KYC-verified (platform approval) and the GSTIN check is shown separately. Whether a listing badge should require a verified GSTIN, not just KYC, is a trust decision for the client |
| 33 | Web security headers | Content-Security-Policy, X-Frame-Options, Referrer-Policy and HSTS are set by the host, not the app. GitHub Pages does not allow custom headers; the new host should send them, and the CSP needs the API and image hosts in its allowlist |
| 31 | Transactional email provider | Brevo's shared click-tracking domain (sendibt3.com) is broken, so some password-reset and verification links land on 404. Brevo ticket #5776257 is open. Brevo's free plan has no switch to turn click tracking off; the durable fix is a provider on our own domain (Resend, Postmark or SES) |
| 26 | Order status notifications | The buyer sees the timeline in the app. Emails or SMS at each status change need the same mail provider or an SMS provider (row 22) |
| 34 | Session tokens in browser storage | Sign-in tokens are kept in the browser's local storage, where a script on the page can read them. Moving them to an httpOnly cookie is not a one-line change: it moves the token out of every request the app builds, so the whole auth path has to change with it (login, refresh, logout, the CORS credential setup, the CSRF guard and every client that talks to the API). That is an auth-architecture change, not a bug fix, so it was left out of this round rather than half-done. Worth doing together with the custom-domain cutover, when cookies can be scoped to the client's own domain. |
| 35 | GST rate on the goods, per category | Placeholder: 18% is set on all 13 categories so the demo can run end to end (an order in a category with no rate is refused, which is why the placeholder was added). These are NOT the client's confirmed rates. Before go-live the client has to confirm the real HSN-wise rate for each category in Admin → Settings; saving a rate there replaces the placeholder and removes the notice on that screen. |
| 36 | Edge WAF answers SQL-shaped text with an HTML 403 | Same edge rule as row 30, seen from the QA side: a search box or a note field containing text that looks like SQL (`' OR 1=1--`) gets a 403 HTML page from the edge before the app sees it. The app itself answers that text with its own JSON 400, so nothing is missing in the product; the fix is edge configuration on the client's own domain, and a branded 403 page is worth adding at the same time. |
