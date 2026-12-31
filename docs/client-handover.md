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
| 16 | Backup schedule and a restore that has been tried | Belongs to the host the client pays for | `server/scripts/backup-db.mjs` exists and fails loudly; no schedule, no restore run, no off-host copy |
| 17 | Error monitoring account | Sentry/Rollbar need the client's account | None. Request ids and JSON logs only |
| 18 | Domain and DNS | Fixes the contact addresses and same-domain cookies | Site runs on a github.io URL today |
| 19 | Hosting plan | Free tiers sleep and cap storage | API on Render, database on Neon |
| 20 | Email sending identity | Mail currently goes through a project-owned Brevo account | SMTP is configured and sending |
| 21 | Product photos for the first real lots | Only the seller has the goods | Demo listings now carry licence-safe category photos; real listings need real photos |

## Not built because it needs a decision first

| # | Item | Decision needed |
|---|------|-----------------|
| 22 | SMS / OTP | No SMS provider is wired. Decide whether delivery OTPs are part of the product |
| 23 | Automated KYC vendor | Today a person reviews documents |
| 24 | GST invoice format | Needs the legal name, GSTIN and invoice numbering the client's accountant uses |
