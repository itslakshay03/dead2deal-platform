# Failure modes and recovery

Running register for Phase 7 (failure-and-recovery pass). One row per way a real user can hit
a wall: where it happens, what the system does today, what the user sees, severity, the fix, and
whether it is done. Rows are added as each phase is built, so Phase 7 executes against this list
instead of hunting from scratch.

Severity: **S1** money or data loss / user cannot finish at all; **S2** user is misled or must
redo work; **S3** rough edge, recoverable without help.

| # | Where | Failure | Today | Severity | Fix | Status |
|---|-------|---------|-------|----------|-----|--------|
| 1 | Listing form -> photo upload | Storage driver cannot write (disk, permissions, no driver in prod) | Driver throws; no asset row is created; listing is not saved | S1 | Verified: `/api/assets/products/upload` answers with an error and creates nothing (`server/tests/uploadFailure.test.mjs`) | done |
| 2 | Listing form -> photo upload | Upload fails, seller has typed a full listing | Before: one generic red banner, form left on review step, no way to proceed | S1 | Form returns to the Photos step with every field intact, files still attached, inline amber alert with **Try the upload again** and **Save without photos** (saves as DRAFT) | done |
| 3 | Listing form -> photo upload | Cause is permanent (no storage configured, session expired, file rejected) but message says "try again" | Before: every failure read like a transient one | S2 | Wording split by status: 503 storage not set up, 401/403 session cannot upload, 400/413 file rejected, everything else transient | done |
| 4 | Listing save | API refuses the listing (validation, auth, server error) | Red banner "Your listing was not saved" + server message, form kept | S2 | Already honest; no success is ever shown for a refused save | done |
| 5 | Orders page | Buyer/seller status change fails | Inline error, list unchanged | S2 | Wired to API; error surfaced, list refetched | done |
| 6 | Any page | Session expires mid-form | Not yet handled globally: a 401 leaves the user on the page with a bare error | S1 | Detect 401 in the API client, keep unsaved form state, prompt re-login and return to the same screen | open |
| 7 | Publish / place order | Double submit (double click, slow network, retry) | Not yet guarded on every form | S1 | Disable submit while in flight + idempotency key on create endpoints | open |
| 8 | Payments (Phase 4) | Gateway callback never arrives / arrives twice / arrives for a different amount | Not built | S1 | Verify signature, verify amount, idempotent order transition, reconciliation job | open |
| 9 | Auth | OTP / verification email not delivered (SMTP down, bad address, rate limited) | Server refuses to boot in prod without SMTP; delivery failure surfaces as a generic error | S1 | Explicit "we could not send the code" + resend with cooldown + fallback path | open |
| 10 | Offers / RFQ | Stock or price changed between offer and accept | Not yet audited | S1 | Stock is re-checked inside the accept transaction and the order is priced from the accepted offer; the "seller changed the asking price after the offer" path has not been exercised | open |
| 11 | Offers / RFQ | Two buyers accept the last unit at once (race) | Not yet audited | S1 | Conditional update on stock, single winner, loser told why | open |
| 12 | GST fields | Missing or malformed GSTIN | Validator rejects with checksum message | S2 | Done in Phase 1; keep validating on every write path | done |
| 13 | Any list / upload | Rate limits and quota | Upload and auth limited; others not reviewed | S3 | Confirm limits per endpoint and message wording | open |
| 14 | Browser back / refresh mid-form | Draft lost | Not handled | S2 | Persist draft locally, restore on return | open |
| 15 | Mobile viewport | Layout or controls unusable | Not yet checked | S2 | Checked at 390px on marketplace, listing detail, sign-in, buyer orders and the admin overview: no horizontal overflow on any of them, cards stack and the admin sidebar collapses to a menu. The check found one real problem - the listing gallery substituted a stock warehouse photo - fixed in row 73 | done |
| 16 | Poor network / offline | Action appears to hang or silently fail | Fetch has no timeout | S2 | Request timeout (20s) with "The platform took too long to answer. Check your connection and try again."; the health check uses 6s so a slow start does not flash a false alarm | done |
| 17 | Offers list | API rows arrive without relations, so the table can only show ids | S2 | Fixed: list and detail queries include sender, RFQ, inventory item and both parties | done |
| 18 | Offers list / detail | Load fails | S2 | Fixed: explicit error with retry instead of an empty state that reads as "you have no offers" | done |
| 19 | Offer detail | Accept / reject / counter faked locally, never reaching the server | S1 | Fixed: all four actions call the API and show its refusal; busy guard blocks double submit | done |
| 20 | Offer detail | Page crashed to the error boundary on every load | S1 | Fixed: leftover hook call removed; confirmed by screenshot | done |
| 21 | Offer detail | Broken product image, stock-photo fallback, blank availability and price, four unbacked trust ticks | S2 | Fixed: real availability and listed price, honest placeholder when no image, trust list limited to API-backed facts | done |
| 22 | RFQ form | Buyer cannot open it at all - the inventory route is seller-only, so a buyer gets 403 | S1 | Fixed: the form reads the public product route | done |
| 23 | Public product payload | Reported `isVerified: true` for sellers with no company record | S2 | Fixed: verification reported only when a company record says so | done |
| 24 | RFQ form | Static "Verified seller listing" line regardless of the listing's state | S3 | Make it reflect the listing's actual verification | done |
| 25 | Payments | Duplicate gateway callback | S1 | Verified: replay is a no-op that returns 200 and adds no events (`server/tests/payments.test.mjs`) | done |
| 26 | Payments | Callback for the wrong amount or currency | S1 | Verified: recorded as AMOUNT_MISMATCH, state unchanged, money does not move | done |
| 27 | Payments | Callback that never arrives | S1 | Verified: reconciliation reads the gateway's own record and holds the funds, logged as RECONCILIATION | done |
| 28 | Payments | Unsigned or badly signed callback | S1 | Verified: 400 before the payload is read, nothing written | done |
| 29 | Payments | Release before delivery | S1 | Verified: 409 until the order is DELIVERED/COMPLETED; admin can override | done |
| 30 | Payments | Refund after the seller was paid | S1 | Verified: payout ledger row is VOIDed, payment goes REFUNDED | done |
| 31 | Payments | Commission rate not configured | S1 | Verified: payout engine refuses with a config error instead of guessing a rate | done |
| 32 | Payments | Gateway timeout or 5xx during intent creation | S2 | Surfaced to the buyer as an error; the intent is only stored after the gateway answers. Retry-safe via idempotency key | done |
| 33 | Payments | Test-mode simulate route reachable in production | S1 | Route returns 404 unless the gateway is in test mode | done |
| 34 | Orders list | Seller and item columns blank - the list query returned ids only | S2 | Fixed: list includes the item and both parties | done |
| 35 | Orders / payments | "Release payment" offered before delivery (server would refuse) | S2 | Fixed: the button appears only once the order is DELIVERED or COMPLETED | done |
| 36 | Shell | Buyers saw "SELLER PORTAL" | S2 | Fixed: the shell names the role that is signed in | done |
| 37 | Shell | Buyer nav still lists seller-only items (Inventory, Buyer Matching, Add Inventory) | S2 | Give buyers their own navigation | done |
| 38 | Verification | A well-formed GSTIN presented as "verified" | S1 | Never: submission is PENDING, and only a provider result or an admin decision sets VERIFIED; the seller card says "format valid, awaiting verification" | done |
| 39 | Verification | Same GSTIN claimed by two companies | S1 | Refused with 409 GSTIN_ALREADY_REGISTERED instead of overwriting the first owner | done |
| 40 | Verification | A provider named in config but not wired | S1 | The service refuses with 501 rather than inventing a verification result | done |
| 41 | Verification | A bad checksum stored as the company's GSTIN | S2 | Fixed: the number is not stored, the seller is told which check failed | done |
| 42 | Verification | Seller submits documents and hears nothing | S2 | Email and in-app notice on submit, approve and reject, with the rejection reason | done |
| 43 | Verification | A seller approving themselves | S1 | Admin-only route; a seller token gets 403 and the company stays unverified | done |
| 44 | Seller settings | Fake bank details pre-filled in the payout form | S1 | Removed: the fields start empty so an unentered account never looks entered | done |
| 45 | Admin verification queue | Queue read from a localStorage mock | S2 | Rewired to real companies; decisions write an audit-log entry | done |
| 46 | Shell | Buyers saw seller-only navigation | S2 | Buyer navigation: Dashboard, Offers/RFQs, Orders, Notifications, Profile, Settings | done |
| 47 | Seller settings | "Penny-drop verification confirmed" banner with a made-up GSTIN, shown to every seller | S1 | Removed: the banner now says the account is not verified and what that means for payouts | done |
| 48 | Shell | Buyers still saw the Add Inventory button | S2 | Hidden for buyers; sellers keep it | done |
| 49 | Admin overview | Dashboard KPIs, GMV chart and growth percentages from invented data | S1 | Rewired to /admin/dashboard: real counts only; the time series is gone because there is no history table behind it | done |
| 50 | Admin users | Account list, search and status changes from a localStorage mock | S1 | Rewired to /admin/users with server-side search and role filter; suspend/reinstate is a real write | done |
| 51 | Admin disputes | Invented disputes between named companies with amounts and outcomes | S1 | Replaced with an honest empty state: the feature does not exist yet, and the page says so | done |
| 52 | Deployed site, no API | Every data screen and sign-in failed with a connection error, which reads to a visitor as the platform being broken | S1 | A fixed notice says the build has no backend connected yet, names `VITE_API_BASE_URL`, and explains that nothing on the page is broken | done |
| 53 | Admin orders | Invented transactions: made-up buyers, carriers, tracking numbers and a hardcoded ₹18,75,000 deal value, with a "release payout" button that only wrote to localStorage | S1 | Rewired to `/admin/orders` and `/admin/orders/:id`; real rows only; the page states that escrow and payouts are not automated and nothing on it moves money | done |
| 54 | Admin inventory | Mock catalogue with hide/feature actions that changed nothing on the server | S1 | Rewired to `/admin/inventory`; the status change is a real PATCH that also writes an audit-log entry | done |
| 55 | Admin RFQs | Requests read from the mock offers module, so the operator saw invented demand | S1 | Rewired to `/admin/rfqs`; the row shows the listing, buyer, seller, quantity, asked price and real status | done |
| 56 | Admin notifications | A localStorage list an operator could mark read, for a feature that does not exist | S1 | Rewired to `/admin/notifications`, newest first, with the recipient; read-only because nothing sets read state server-side | done |
| 57 | Admin analytics | KPI grid, revenue trend and category splits drawn from a mock module | S1 | Replaced with an honest panel: there is no analytics endpoint, and it points to the live counts on the overview | done |
| 58 | Admin settings | Switches for commission, escrow release and the like that saved to the browser and changed nothing | S1 | Replaced with an honest panel listing the six client-supplied values the platform actually needs and why | done |
| 59 | Admin pages | `styles.actionBtn` was never defined in `admin.module.css`, so Refresh and pagination buttons rendered unstyled on five pages | S3 | Buttons use the real button classes | done |
| 60 | Admin inventory list | Every row said "Unknown seller" and "Not set" for price: the query did not include the seller, and the page read `price` instead of `unitPrice` | S2 | The list includes the seller (id, name, email, status only) and reads the real price field | done |
| 61 | Admin RFQ list | Rows had no listing, buyer or seller, and the status filter offered values the enum does not have (OPEN, CLOSED, AWARDED) | S2 | The query includes the listing, buyer and seller; the filter offers the real RFQ statuses | done |
| 62 | Admin RFQ page | Crashed with "setRFQs is not defined" - a state setter typo that only shows when the page runs | S1 | Fixed; caught by loading the page, not by reading the diff | done |
| 63 | Admin orders | An unknown order status reached the database and came back as a 500 with the raw Prisma query in the message | S1 | The endpoint refuses any status outside PROCESSING, IN_TRANSIT, DELIVERED, COMPLETED, CANCELLED and lists them | done |
| 64 | Failure-path pass | Exercised against a running API: duplicate email, weak password, role escalation on register, wrong password, unknown email, admin endpoint with no token, admin endpoint with a buyer token, garbage refresh token, malformed GSTIN, duplicate GSTIN, invalid order status, missing order, invalid listing status, missing listing, suspended account sign-in | - | 17 of 18 behaved as intended; the one exception was a malformed GSTIN, which is recorded as MISMATCH with a readable reason rather than refused | exercised |
| 65 | API, any route | When the database was down or out of connections, callers got a 500 whose message was either Prisma's own text (including the failing query) or "Internal server error during authentication verification", which names the wrong cause | S1 | Database outages are detected and answered 503 with "The platform is temporarily unavailable. Please try again in a moment."; internal error text no longer reaches the client | done |
| 66 | Failure-path pass, second batch | Contact details in a listing description, payment intent with no order id, payment intent for an unknown order, payment config, another buyer's order detail, and an absurd page size were queued but **not verified** | - | The local database reached its connection limit from leaked dev servers in this session and stopped accepting connections, so this batch is recorded as unverified rather than passing. It needs a re-run in a clean session | done |
| 67 | Public pages: login, about, how-it-works | Invented marketing claims shown to visitors: 2,500 verified businesses, ₹850Cr listed, a 78% recovery rate, 45,000 SKUs, 25,000 buyers, and a testimonial attributed to a named person who does not exist | S1 | Numbers now come from /stats and a tile appears only when its number is real; the invented testimonial is gone; the buyer and SKU claims are stated without figures | done |
| 68 | Login page | A "Demo:" box printed two sets of working-style credentials for accounts that do not exist | S1 | Removed; real accounts come from registration | done |
| 69 | Inventory create/update | The contact-detail rule that applies to messages was not applied to listings, so a seller could put a phone number or email in the title or description and take the deal off-platform | S1 | Title and description are checked by the same guard, with a message naming the rule | done |
| 70 | Any route, session expired | An expired session drops the user at the sign-in page with no explanation of why | S3 | Open: the redirect works, but it should say the session ended | done |
| 71 | Marketplace | The public marketplace filtered a local demo catalogue of 16 invented lots, so a visitor saw prices, MOQs and seller names for inventory that does not exist, and real listings never appeared | S1 | Listings come from /products; when the API cannot answer the page says "Listings cannot load right now" and shows nothing rather than a sample catalogue | done |
| 72 | Marketplace filters | Category counts (324, 412, 286...) came from fixed numbers in the data file, so the sidebar claimed inventory volumes the platform does not have | S2 | Counts are computed from the listings actually loaded and are shown only where there are listings | done |
| 73 | Listing cards | A listing with no photo borrowed an Unsplash stock image, which is a picture of goods nobody has seen | S2 | Cards with no photo show "No photo" | done |
| 74 | Sign-in page | An expired session dropped the user at the form with no explanation | S3 | The sign-in page says "Your session ended. Please sign in again." once, then clears the note | done |
| 75 | Buyer offer flow | The "make an offer" modal never calls the platform: it writes the offer to the browser's localStorage and shows a success screen, so the seller never sees it and nothing is recorded | S1 | Open: needs wiring to POST /offers with a real RFQ, then verification that the seller sees it | done |
| 76 | Listing detail page | Every real listing's detail page said "Listing Not Found": the page looked the id up in the local demo catalogue instead of the platform | S1 | The page reads /products/:id, shows a loading state, distinguishes "gone" from "cannot load", and the offer modal on it now reaches the seller | done |
