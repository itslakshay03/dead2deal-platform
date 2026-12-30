# What the client still has to supply

Running list, added to as each phase lands, so the consolidated ask at the end is complete
rather than remembered. Each item says which phase needs it and what it blocks.

## Phase 2 - listings and images
- **Cloudinary account** (cloud name, API key, API secret) for real product images. Until then uploads use the server's local disk, which is fine for a demo and wrong for production.
- **SMTP credentials and a from-address** (`MAIL_FROM`). Production refuses to boot without them, because password reset and verification email cannot work without a sender.

## Phase 4 - payments (in progress, test mode)
- **Gateway account in the client's name** with KYC completed (Razorpay by default): key id, key secret, and a webhook secret for the endpoint we register. KYC takes weeks, so this should start now.
- **Commission percentage** the platform keeps per transaction. No default is assumed; payouts refuse to compute without it.
- **Payout timing** - how many days after delivery the seller is paid. Same rule: no default.
- **Platform GSTIN and legal name** for the platform fee invoice, plus the GST rate that applies to the fee if it differs from 18%.
- **Refund policy** - who may refund, within what window, and what is deducted (gateway fees, restocking) so the refund rules can be enforced rather than improvised.
- **Bank account and IFSC** for seller payouts, and whether payouts are per-order or batched.

## Phase 5 - trust and verification
- **GSTN API access or a verification vendor** (account, API key, and which endpoint is licensed to us) for real GSTIN checks. Until it exists every submission waits for a person to check it against the GST portal, which does not scale past a few sellers a day. The provider adapter is written; only the client is missing.
- **Who performs verification and how fast** - the platform team or the client's compliance desk, and the turnaround the seller is promised in the email.
- **What verification unlocks** - whether an unverified business may list at all, or may list but not receive payouts. The approval gate is built but currently permissive, because that is the client's policy to set.
- **Company document set** - beyond GSTIN, which documents are required (PAN, incorporation certificate, cancelled cheque) and where they are stored.

## Phase 6 - admin and deployment
- **Hosting for the API** (the web app can go to GitHub Pages from CI, but the API needs a real host with Postgres) and the public URL for it, which goes into the repository variable VITE_API_BASE_URL so the deployed site talks to the right API.
- **Domain and DNS access**, so the app and API can sit on the client's own domain.
- **Who operates the admin desk** - verification queue, account suspensions, refunds - and whether that is the client's staff or ours.
- **Dispute policy** if disputes are to be built: who decides, within what window, and what evidence is required. Nothing exists today and the admin page says so rather than showing invented cases.

- **API hosting and its public address** - the deployed site has no API behind it yet, so every data screen is empty until the API is hosted and `VITE_API_BASE_URL` is set to its address at build time.

## Demo data
- **Real product photos** for the demo catalogue. The 57 demo lots currently show no image at all, because a stock photo that is not the actual goods makes the page look less trustworthy than an empty slot. Any photos he sends, or a yes to a stock library he is happy with, can be dropped straight in.

## Phase 8 - operations
- **An error tracker account and its DSN** (Sentry, Rollbar or similar). The API logs one JSON line per failing request with a request id that the response also carries, so errors are traceable today, but nothing aggregates or alerts. Wiring a tracker needs the client's own account and a dependency in this build.
- **Where the logs go** - the host's log collector, or a decision to use the tracker's own logging. Right now stderr is the only destination.
- **A nightly backup schedule on the host**, with `pg_dump` matching the database's major version, storage that is not the database server, and one restore actually tried. The backup script is written and refuses to produce a bad file, but a schedule belongs to whatever runs it.
- **TLS and the certificate** for the API domain, and restricting database access to the API host.
- **A content security policy for the static site**, which GitHub Pages cannot set for a project site: it needs a proxy or CDN in front of it, or the app served from the client's own domain. The API already sends a full set of security headers; the static site sends none beyond HSTS.

## Launch
- **Domain and hosting** for the app and the API, and who owns the DNS.
- **Legal page content** - terms, privacy, refund policy, seller agreement - in the client's own words.
