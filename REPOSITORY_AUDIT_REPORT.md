# Dead2Deal Platform — Repository Audit Report

**Audit date:** 18 October 2026  
**Scope:** Entire repository, excluding exhaustive review of generated dependencies (`node_modules`) and compiled output (`dist`). Both directories were inspected structurally and are correctly untracked.  
**Repository state:** Audit performed with existing uncommitted user changes preserved.

## 1. Executive summary

Dead2Deal is a substantial full-stack B2B surplus-inventory marketplace. It contains a React 19/Vite 8 single-page application, an Express 4 API, Prisma/PostgreSQL persistence, and a large in-memory fallback implementation. Buyer, seller, and administrator workflows are represented across authentication, inventory, marketplace browsing, RFQs, offers, orders, notifications, analytics, and administration.

The repository builds successfully, and the core backend authentication suite passes all 35 assertions. The code has a sensible high-level separation between pages, reusable components, frontend services, Express controllers, repositories, validators, and persistence. Role-based API protection and record ownership checks are present in important marketplace flows.

It is not yet production-ready. The most important finding is that `GET /api/auth/me` can expose `passwordHash`, because the authentication middleware removes `password` but not `passwordHash`. Other material risks are permissive CORS, usable default JWT secrets, browser-local refresh tokens, missing rate limiting, client-controlled order totals, permissive order/RFQ state transitions, and a silent switch to non-persistent in-memory storage when PostgreSQL is unavailable. Much of the frontend also remains mock/localStorage-driven rather than consistently API-backed.

**Overall assessment:** strong and feature-rich prototype; medium maintainability; high production risk until the critical security and data-integrity items are resolved.

## 2. Repository inventory

### Top-level structure

| Path | Purpose | Notes |
|---|---|---|
| `src/` | React frontend | 170 files; pages, components, contexts, services, mock data, and design tokens |
| `server/` | Express/Prisma backend | 42 non-vendor files; API, controllers, repositories, validation, DB layer, schema, seed |
| `scratch/` | Script-based verification suites | 8 files covering auth, integration, marketplace, PostgreSQL, routes, and admin |
| `dist/` | Generated Vite production build | Present locally and ignored by Git |
| `node_modules/` | Installed root dependencies | Present locally and ignored by Git |
| `overall_img.png` | Large reference image | Approximately 1.9 MB |
| `README.md` | Setup and architecture guide | Useful but contains encoding corruption and some claims that need qualification |
| `walkthrough.md`, `walkthrough_3` | Historical implementation notes | The extensionless duplicate-like file should be clarified or archived |

### Size profile

The tracked project contains 230 files. Excluding vendor and build output, the main text footprint is approximately:

| Type | Files | Lines |
|---|---:|---:|
| JSX | 90 | 19,392 |
| CSS | 58 | 14,974 |
| JavaScript | 61 | 10,052 |
| Test scripts (`.mjs`) | 8 | 2,240 |
| Prisma schema | 1 | 255 |
| Markdown | 2 | 335 |

The working directory contains over 20,000 files because installed dependencies are present. Neither `node_modules` nor `dist` is tracked.

## 3. Architecture and feature coverage

### Frontend

- React 19 with React Router 7 and Vite 8.
- Route-level lazy loading for most feature pages.
- Three global contexts: authentication, notifications, and cart/wishlist commerce.
- CSS Modules plus global design tokens and animation styles.
- Dedicated buyer, seller, admin, authentication, and public-information experiences.
- Frontend service layer for API calls (`apiClient`, auth, inventory, products, RFQs, offers, orders, and admin).
- Extensive static seed/mock datasets and browser `localStorage` persistence remain active in multiple flows.
- Recharts powers dashboard visualization; Lucide supplies icons.

The central route table defines more than 40 page routes. Role-aware route guards protect seller and admin areas, while the server remains the real authorization boundary.

### Backend

- Express API with Helmet, CORS, JSON/body parsing, centralized 404 and error middleware.
- Approximately 53 explicit API endpoint declarations across health, auth, products, inventory, RFQs, offers, orders, notifications, admin, and role-verification routes.
- JWT access and refresh tokens, bcrypt password hashing, and role middleware for `BUYER`, `SELLER`, and `ADMIN`.
- Controllers delegate most data access to repositories.
- Zod validation is present for authentication and core marketplace payloads.
- Prisma schema defines `User`, `Company`, `RefreshToken`, `InventoryItem`, `RFQ`, `Offer`, `Order`, `Notification`, and `AuditLog`, with useful indexes and relations.
- The database proxy chooses Prisma when connected and otherwise uses a 1,142-line in-memory database emulation.

### Data flow maturity

The system currently has two overlapping application modes:

1. API-backed workflows using Express and Prisma/in-memory repositories.
2. UI prototype workflows backed by static JavaScript data and `localStorage`.

This enables rich demonstrations without infrastructure, but it creates duplicated sources of truth and makes end-to-end behavior inconsistent. Completing the migration to API-backed state should be treated as a major product milestone.

## 4. Verification results

| Check | Result | Details |
|---|---|---|
| Frontend production build | **Pass** | Vite transformed 2,605 modules and completed in 1.24 s |
| Backend authentication suite | **Pass** | 35 passed, 0 failed |
| Git generated-file check | **Pass** | `dist`, root `node_modules`, and server dependencies are untracked |
| Full integration/marketplace/PostgreSQL/admin suites | **Not run** | Some suites depend on database/runtime conditions; they should be run in CI with controlled services |
| Lint/type check | **Unavailable** | No ESLint, TypeScript, or equivalent static-analysis script is configured |

The build's largest lazy chunk is the seller dashboard at about 429 kB (121 kB gzip), while the main application chunk is about 329 kB (97 kB gzip). These are reasonable for a prototype but worth monitoring.

## 5. Findings and risks

### Critical/high priority

#### A. Password hash exposure through the authenticated profile endpoint

`server/src/middleware/authMiddleware.js` destructures only `password` from the database user and places every other property on `req.user`. Because the schema and records also contain `passwordHash`, `server/src/controllers/authController.js#getMe` returns that hash in `GET /api/auth/me`.

**Impact:** Any authenticated user can receive their password hash. Hashes should never cross the API boundary; exposure increases the damage of client compromise and enables offline cracking attempts.

**Fix:** Remove both fields explicitly (`password` and `passwordHash`) or, preferably, use a centralized allow-list serializer that returns only safe user fields. Add an automated assertion that neither field appears in any auth/admin response.

#### B. Production can start with repository-known JWT secrets

`server/src/config/env.js` supplies working default access and refresh secrets. The application can therefore start without secure environment configuration.

**Impact:** Tokens can be forged if production is deployed with defaults.

**Fix:** Allow defaults only in development/test. In production, require long, independently generated secrets and fail startup if absent or equal to known development values.

#### C. CORS effectively allows every origin

The CORS callback in `server/src/app.js` returns `callback(null, true)` even when the origin does not match the allow-list.

**Impact:** The configured allow-list provides no restriction. This becomes especially dangerous if authentication later moves to cookies.

**Fix:** Reject unknown origins in production, retain explicit local origins only in development, and test allowed/blocked cases.

#### D. Order price and inventory integrity are not enforced atomically

`createOrder` accepts `totalAmount` from the client, does not visibly recompute it from trusted inventory/offer data, and suppresses errors from inventory decrement. Order creation and stock reduction are not wrapped in a guaranteed database transaction.

**Impact:** A buyer may submit a manipulated total; overselling or an order/stock mismatch is possible under concurrency or decrement failure.

**Fix:** Calculate totals server-side, validate quantity against current stock, perform order creation and conditional stock decrement in one Prisma transaction, and reject insufficient inventory.

### Medium priority

#### E. Refresh and access tokens are stored in `localStorage`

Both JWTs are readable by JavaScript. Any successful XSS can steal the long-lived refresh token.

**Fix:** Prefer a Secure, HttpOnly, SameSite refresh-token cookie and keep the short-lived access token in memory. Pair this with a strict Content Security Policy and token rotation/reuse detection.

#### F. No request throttling or brute-force protection

There is no rate limiter around login, registration, refresh, or other sensitive endpoints.

**Fix:** Add IP/account-aware throttling, progressive delays or temporary lockouts, and production monitoring for repeated failures.

#### G. State-transition authorization is too broad

RFQ status updates accept an unvalidated status directly and allow either participating party to perform the update. Order updates allow buyers to cancel at any stage and sellers/admins to set broad statuses without an explicit transition graph. Offer flows should be reviewed under the same rule.

**Fix:** Define allowed state transitions by current state and actor role, validate all enum values, and record every transition in audit history.

#### H. Silent database fallback is unsafe for production

If PostgreSQL is unavailable, the API reports success and switches to volatile memory. This is useful locally but can make a production deployment appear healthy while losing all writes after restart.

**Fix:** Disable fallback when `NODE_ENV=production`; fail readiness/startup when the required database is unavailable. Keep fallback explicitly opt-in for development and tests.

#### I. Duplicate compatibility fields weaken the data model

The Prisma schema keeps parallel fields such as `password`/`passwordHash`, `name`/`companyName`, `gstNumber`/`gstin`, and several pricing aliases. This already contributed to the hash-exposure bug.

**Fix:** Select canonical fields, migrate existing data, remove compatibility aliases, and map legacy inputs only at the API edge.

#### J. Mock data and API state coexist

Cart, wishlist, notifications, admin screens, analytics, matching, and parts of the marketplace use local browser data or static modules. Data may differ across browsers and from backend records.

**Fix:** Inventory every `localStorage` key and static dataset, identify the system of record for each domain, and migrate one vertical workflow at a time to backend APIs.

### Low priority and maintainability

- No linting, formatting, type checking, coverage reporting, or standard test runner is configured.
- Several components are very large: `ProductDetailPage.jsx` exceeds 1,100 lines, `OfferDetailPage.jsx` exceeds 800, and `AddInventoryPage.jsx` exceeds 700. Split domain logic, view sections, and forms into testable units.
- The in-memory database is over 1,100 lines and mimics Prisma behavior incompletely; divergence risk will grow.
- README and source comments display mojibake (for example corrupted em dashes, tree characters, and emoji), indicating inconsistent encoding/display handling.
- The root package metadata has an empty description and author and points `main` to a nonexistent `index.js`; these fields should be corrected or removed for a private app.
- External Unsplash URLs are used throughout; production should define an asset policy, stable fallbacks, and appropriate CSP/image-host configuration.
- Forgot-password and several public/contact actions appear demonstrative rather than connected to durable delivery workflows.
- `walkthrough_3` has no extension and unclear lifecycle; historical artifacts should be moved to a documentation/archive area.

## 6. Strengths

- Clear feature breadth and role-specific information architecture.
- Good route-level code splitting and reusable UI organization.
- Backend controller/repository separation is a sound base for continued development.
- Ownership checks exist for inventory, RFQs, orders, and related records.
- Public product endpoints are separated from private seller inventory endpoints.
- Passwords are bcrypt-hashed, refresh tokens are revocable, and admin registration is blocked.
- Zod validation, Helmet, centralized error handling, pagination limits, and role middleware are already in place.
- Prisma relationships and indexes cover the principal lookup paths.
- Generated/vendor files are kept out of Git.
- The checked build and core auth suite are healthy.

## 7. Recommended delivery plan

### Phase 0 — Immediate security patch

1. Stop `passwordHash` and all credential fields from leaving the server.
2. Require production JWT secrets and restrict production CORS.
3. Add regression tests for response-field redaction and CORS behavior.
4. Add rate limiting to auth endpoints.

### Phase 1 — Transaction and authorization integrity

1. Recompute order prices on the server and atomically reserve/decrement stock.
2. Implement actor-aware RFQ, offer, order, escrow, and fulfillment transition rules.
3. Ensure every mutation validates ownership and writes an audit event where appropriate.
4. Make PostgreSQL mandatory in production and expose separate liveness/readiness checks.

### Phase 2 — Consolidate application state

1. Replace localStorage/mock domain data with API-backed resources.
2. Keep only truly client-local preferences in browser storage.
3. Move refresh authentication to HttpOnly cookies and add CSRF controls where required.
4. Remove duplicate schema fields after a migration.

### Phase 3 — Engineering quality

1. Add ESLint, Prettier, and either TypeScript or robust runtime schemas at all boundaries.
2. Adopt a test runner and add unit, API integration, authorization-matrix, and browser smoke tests.
3. Run PostgreSQL-backed tests in CI, plus build, audit, lint, and migration validation.
4. Refactor oversized pages and the in-memory database into smaller modules.
5. Correct encoding and synchronize README claims with automated CI results.

## 8. Suggested CI acceptance gates

- Clean install from both lockfiles.
- Prisma schema validation and client generation.
- Lint and format checks.
- Frontend production build.
- Backend unit/API tests with PostgreSQL service.
- Authorization matrix tests for all roles and cross-account access.
- Dependency and secret scanning.
- Browser smoke tests for login, inventory listing, RFQ/offer negotiation, order creation, and admin review.
- A rule preventing credential fields (`password`, `passwordHash`, token hashes) from appearing in JSON responses.

## 9. Working-tree note

The audit did not modify the user's active application work. At audit time, Git showed:

- Deleted: `Detained Students List IT CE.xlsx`
- Modified: `src/components/ui/OfferModal.jsx`
- Modified: `src/components/ui/RFQModal.jsx`
- Modified: `src/pages/ProductDetail/ProductDetailPage.jsx`

This report is the only file added by the audit. The Vite build regenerated ignored files under `dist/`.

