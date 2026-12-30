# Dead2Deal, Handover

**Phase 8 close, prepared 30 December 2026.** This document is built from the project register
(`docs/failure-modes.md`), the client ask (`docs/client-inputs.md`) and the operations record
(`docs/operations.md`), and from checks run against the build on the day. Where something could
not be verified, it says so rather than claiming it works.

Two facts up front, because they decide how the demo may be shown:

> **Payments are simulated inside the platform.** The checkout, order states and payout figures
> are real platform code, but the payment provider behind them is the platform's own simulated
> one. Razorpay is not connected: the account has no keys, no card and no webhook, and its
> dashboard will not open until a PAN is entered. Connecting it needs the client's PAN and KYC,
> after which the account's key id, key secret and webhook secret are configured on the server.
> No real money can move until that happens.

> **The demo catalogue deliberately carries no product photos.** Every demo lot shows a
> "NO PHOTO" block instead of an image. A stock photo that is not the actual goods makes a
> listing look less trustworthy than an empty slot, so nothing was filled in. Real photos, or a
> stock library the client is happy with, drop straight into the same slots.

---

## 1. What is finished and verified

Each line says what it does and how it was checked. "Run" means the behaviour was exercised
against the running API, not read in the code. "Screen" means the page was opened in a browser
and the resulting image inspected. "CI" means the automated workflow on GitHub ran green.

### Catalogue, search and storefront
- **Marketplace with working search and filters**: keyword, category, location, price range,
  quantity and condition, with sorting and pagination that survives a reload. Run against the
  API, and the paged result was read back after a refresh.
- **Seller storefront**: the seller's details, verification state, live listings and response
  record, on one page. Screen.
- **Listing detail**: a real listing's own page, with its condition, quantity, price, seller and
  a working request-for-quotation and offer path. Screen.
- **Saved items**: the heart on a listing writes to the account, survives a reload, and the
  wishlist page lists what was saved. Run and screen.
- **No invented imagery**: a listing without a photo shows a plain placeholder, and a seller who
  is not verified is never labelled as verified. Both were found as defects during the build and
  fixed (register rows 78 to 82).

### Orders and money path
- **Order detail with a status timeline**: every state change is recorded with a timestamp and
  rendered in the buyer's own timezone. The timezone handling was a real defect, found and fixed
  (an order showed times shifted by hours), and the timeline was re-shot after the fix.
- **Payment states**: pending, secured, payout pending and paid out. These drive the order rather
  than sitting in a table nobody reads.
- **Commission and payout** are computed from the client's configured numbers. There is no
  default: without `PLATFORM_COMMISSION_PERCENT` the payout refuses to compute instead of
  inventing a rate. Run.
- **Idempotency**: a repeated create or money call with the same key returns the first result
  rather than charging or ordering twice. Proven in CI against a real server.

### Reviews and disputes
- **Reviews and ratings only after a completed order**, one per order per side, attributed to the
  account that wrote them, with no anonymous reviews. Run and screen. Where there are none, the
  page says there are none rather than showing invented ones.
- **Dispute flow end to end**: the buyer raises it from the order, the admin reviews it, the
  resolution is recorded, and the payout follows the resolution. Run, and the money path was
  checked separately.

### Admin
- **Analytics and settings endpoints and pages**: the two pages that used to say "not built" now
  read real counts and the platform's own configured values. Screen.
- **Disputes queue** with resolution. Screen.
- **Users, sellers, KYC, orders, offers, RFQs and the audit log** are all reachable and reading
  from the API.

### Accounts and access
- **Sign up, sign in and sign out** with hashed passwords and signed, time-limited tokens.
- **Password reset** proven end to end: request, single-use signed link, new password, old one
  rejected. When the server has no mail configured, the page says the mail could not be sent
  instead of telling the user to check an inbox. Run.
- **Email verification** proven end to end: the link confirms once, the second use says it was
  already confirmed, a tampered signature is refused, and the signed-in banner asks an
  unconfirmed account to confirm. Run and screen. Two defects were found and fixed here: a broken
  layout in the failure state, and a double-submit that made a fresh link report "already
  confirmed".
- **Admin sign-in is a separate door**: an admin account signs in through the admin portal only.

### Public pages, legal and SEO
- **Legal pages are explicit placeholders** the client can edit in one file, with no invented
  company name and no invented "last updated" date.
- **Help/FAQ, How it works and Resources** rewritten to describe what the platform actually does.
  The FAQ previously promised a 2 to 4 percent fee, a 14 to 28 day time to deal, named freight
  carriers with live GPS, an RBI escrow account and automatic verification of company documents.
  None of that was true, so all of it is gone. The pages now describe seller-declared condition,
  the fee shown on the order summary, recorded RFQ rounds, the dispute path, and what a
  verification badge actually means.
- **Per-page titles and descriptions** on the public pages, including listing detail and seller
  storefront, checked by reading the live page's title. **`robots.txt`** and a **`sitemap.xml`**.

### Accessibility and mobile
- **28 pages checked at 390px wide**: no horizontal overflow anywhere, no image without alt text,
  no button or link without an accessible name, no console errors. Fixes that came out of it: a
  missing page heading on the marketplace, two headings competing on three dashboard pages,
  unlabelled search boxes, filters and per-row status dropdowns, and fourteen profile form fields
  whose visible labels were never associated with their inputs.
- **Mobile screenshots** of the main screens were taken from the current build and inspected.

### Operations
- **Request ids and JSON error logs**: every response carries `X-Request-Id`, and every failing
  request writes one parseable line with the same id, so a screenshot from a user traces to a log
  line. Verified by making the requests.
- **Fatal process handlers**: an exception outside a request logs and exits so the host restarts
  a clean process, instead of serving from a broken one. Verified by causing the failure.
- **Backup script** with retention, which strips Prisma-only URL parameters, deletes a partial
  dump on failure and refuses an empty one. Every failure path was run for real. A successful
  dump from this script has **not** been produced here; section 2 says how backups actually stand
  today.
- **Security and performance measured** on the live hosts: full security headers on the API, CORS
  allowlist refusing a foreign origin with 403, rate limits that really do return 429, no secret
  of any kind in the deployed JavaScript bundle, live site TTFB 40 to 58 ms, hosted API 232 to
  718 ms for health and 243 to 309 ms for a product list.

---

## 2. What is left, and why

- **Backups rest on the database host's point-in-time restore, and that window is six hours.**
  The live Neon project is on the free plan, which keeps six hours of restore history and no
  scheduled snapshots. It was proven for real: a branch was forked from production at 8:00 PM and
  a read-only query on that branch returned the order created at 6:49 PM with its amount and both
  of its status events, so the restored copy held real data. Production was not touched. The limit
  matters: a bad change noticed the next morning cannot be recovered, because beyond six hours
  there is no backup at all. Real cover means the paid Neon plan or a nightly dump stored off the
  database host. The dump script in this repository is written and fails safely, but this build
  machine's `pg_dump` is version 14 while the database is 19, so the first scheduled dump and
  restore still have to be set up where they will run.
- **The static site sends no security headers beyond HSTS.** GitHub Pages does not let a project
  site set response headers. A content security policy has to be added at a proxy or CDN in front
  of the site, or on the client's own domain.
- **Session tokens live in `localStorage`, not httpOnly cookies.** Any cross-site scripting could
  read them. Fixing it properly means `SameSite=None; Secure` cookies, credentials on one named
  origin, and a change to how the app restores a session. That is a session-model change, not
  something to do half-way at the end of a build.
- **Verification is manual.** A GSTIN is checked for format and then sits at "format valid,
  awaiting review" until a person checks it. A checksum-valid GSTIN is never presented as
  verified. Automated checks need the client's GSTN access.
- **The admin sidebar's dispute count does not refresh** after a dispute is resolved without a
  page reload. Cosmetic, known, unfixed.
- **Signed-in pages keep the generic site title.** They are behind authentication and are not
  indexed, so this was left below the public pages.
- **Dependency vulnerability scanning has not run.** `npm audit` needs the package registry,
  which this build machine cannot reach. It should run in CI, where it can.
- **The API does not compress responses.** Worth adding at the host. It changes nothing on the
  static site, which the CDN compresses itself.
- **Payments are simulated.** See the box at the top.

---

## 3. What the client must supply

Each item says what it unblocks. The first three decide whether this can go live at all.

### Money
- **Razorpay PAN and KYC, then the account's key id, key secret and webhook secret.** Until these
  exist the payment step is a simulation inside the app and no real money can move. KYC takes
  weeks, so it should start now.
- **The commission percentage** the platform keeps per transaction. No default is assumed: the
  payout refuses to compute without it.
- **Payout timing**: how many days after delivery a seller is paid. Same rule.
- **Platform GSTIN and legal name** for the platform-fee invoice, and the GST rate that applies
  to the fee if it differs from 18 percent.
- **Refund policy**: who may refund, within what window, and what is deducted.
- **Bank account and IFSC for seller payouts**, and whether payouts are per order or batched.

### Mail
- **SMTP credentials and a from-address.** Until they exist, password reset and email
  verification cannot send anything. The pages say exactly that rather than pretending a mail
  went out, which is honest behaviour but not a finished flow.

### Images
- **A Cloudinary account** (cloud name, API key, API secret) for real product images, plus the
  photos themselves or a stock library the client is happy with. The demo shows none by choice.

### Trust and verification
- **GSTN API access or a verification vendor** for real GSTIN checks. Until then every submission
  waits for a person, which does not scale past a few sellers a day.
- **Who verifies, and how fast**: the platform team or the client's compliance desk, and the
  turnaround sellers are promised.
- **What verification unlocks**: may an unverified business list at all, or list but not be paid?
  The gate is built and currently permissive because that is a policy decision.
- **The document set** required beyond GSTIN, and where documents are stored.

### Hosting and operations
- **What runs today**: the demo API runs on a free Render web service with a free Neon Postgres,
  both under the client's own account, and the web app is on GitHub Pages. That is demo-grade.
  The free service sleeps when idle, which is why the first request after a pause takes about a
  second, and the free database tier keeps limited backup history.
- **The client's own production hosting and database** for the API, with its public URL, and a
  decision on who operates it. Deploys are already automatic: the web app builds and publishes
  from CI on every push to main, and the API redeploys from a deploy hook on any push that touches
  `server/**`. That path has run, and the live API now serves the current server code: it returns
  `X-Request-Id`, and a route added later answers 401 rather than 404.
- **Domain and DNS access**, so the app and API can sit on the client's own domain, with TLS.
- **A content security policy at the CDN or proxy** in front of the static site.
- **An error tracker account and DSN** (Sentry or similar) if errors should be aggregated and
  alerted, rather than only logged.
- **A backup plan beyond six hours.** The free Neon plan restores to any point in the last six
  hours, which covers a mistake found the same evening and nothing older. The client's choice is
  the paid plan with longer history, or a nightly dump stored off the database host with
  `pg_dump` matching the database's major version, and one restore tried from it.
- **Database network access restricted** to the API host.
- **Who owns the two hosting accounts.** They are not the same account, and neither is a
 client account yet. The API runs on Lakshay's personal Render account
 (`lakshayanand3939@gmail.com`, workspace "My Workspace", service `dead2deal-api`), and the
 database runs on the project Gmail's Neon account (`dead2deal.platform@gmail.com`, project
 `dead2deal`, branch `production`). Both logins are in the Instinct vault, and the redeploy is
 driven by the repository secret `RENDER_DEPLOY_HOOK_URL`, which points at that one service.
 On handover the client needs control of both accounts, or the platform re-created under
 accounts they own; either way, rotate the Render deploy hook secret and reissue the Neon
 connection string in the Render environment variables at the moment of transfer.

### Content and policy
- **Legal page content**: terms, privacy, refund policy and seller agreement, in the client's own
  words. The current pages are marked placeholders so nobody mistakes them for final.
- **Who operates the admin desk** (verification queue, suspensions, refunds), and whether that is
  the client's staff or ours.
- **The dispute policy**: who decides, within what window, and what evidence is required.

---

## How this was checked

The web app is deployed from CI to GitHub Pages, and the API is hosted separately. During the
build every feature above was exercised against a running API and database, the pages were opened
in a browser and the resulting screenshots inspected before anything was reported as working, and
the automated build-and-test workflow ran green on every push. The register in
`docs/failure-modes.md` lists every defect found along the way, 87 rows, with what it was and what
fixed it. The open rows are exactly the items in section 2.
