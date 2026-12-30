# Operations: monitoring, backups, security

What is in the code, what was verified by running it, and what the host or the client still has
to provide. Everything below was checked against the running API in this build; where something
could not be proven here, it says so instead of claiming it works.

## Error monitoring

**In place.**

- Every request gets an id. The API answers with an `X-Request-Id` header, and a client-supplied
  `x-request-id` is kept when it is 64 characters or fewer. Verified: `curl -D-` against
  `/api/health` returned `X-Request-Id: 29b4d7be-...`.
- Every response of 400 or above writes one JSON line to stderr with the time, request id,
  method, path (query string stripped), status, duration, and the user id when signed in.
  Verified: a request to `/api/nope` produced
  `{"level":"info","kind":"request","requestId":"4d947bc6-...","method":"GET","path":"/api/nope","status":404,"ms":4}`.
- Unhandled errors log one JSON line with the request id and the top of the stack, and a 500
  response carries the same `requestId`, so a screenshot from a user can be traced to a log line.
- A database outage is reported as 503 with a plain message, not a Prisma stack trace.
- An exception outside a request, or a rejected promise nobody handled, logs one JSON line and
  exits non-zero so the host restarts a clean process. Verified: starting a second API on a busy
  port produced `{"kind":"uncaught_exception","message":"listen EADDRINUSE..."}` and the process
  exited instead of half-running.

**Not in place.** There is no hosted error tracker (Sentry, Rollbar, Datadog). Wiring one needs
the client's own account and DSN plus a dependency in this build, so it is on the client-inputs
list rather than faked. Until then, monitoring means whatever collects the process's stderr.

## Backups

`server/scripts/backup-db.mjs` writes a custom-format `pg_dump` into `BACKUP_DIR`, keeps the
newest `BACKUP_KEEP` (default 7), and removes the rest. It refuses to run without `DATABASE_URL`,
strips Prisma-only URL parameters that `pg_dump` rejects (`?schema=public`), deletes a
half-written dump on failure so a broken file never looks like a backup, and fails loudly on an
empty file. `PG_DUMP` points it at a specific binary when the host keeps it outside `PATH`.

**What was verified here.** Every failure path was run for real: missing `DATABASE_URL`, a
missing binary, `pg_dump` exiting non-zero, and the server refusing the dump. Each produced a
clear failure and left no dump behind.

**What was not verified here.** A successful dump. This sandbox ships `pg_dump` 14 while the
database runs 19, and `pg_dump` refuses to dump a newer server. That is a property of this
machine, not of the script, but it means the first successful backup must be run and restored on
the real host before anyone counts backups as working.

**What the host must provide.** A nightly schedule (cron or the platform's job runner) running
that script with the production `DATABASE_URL`, a `pg_dump` whose major version matches the
database, somewhere to keep the files that is not the database server itself, and a restore that
has actually been tried once. A managed Postgres usually offers automated backups and
point-in-time recovery; if the client uses one, that replaces this script and should be confirmed
in writing.

## Security checks

Verified in the code and against the running API:

- `helmet` sets the standard security headers on every response; `x-powered-by` is disabled.
- CORS is an explicit allowlist. Requests from any other origin are rejected with 403, in every
  environment; localhost is allowed only outside production.
- Rate limits: a global ceiling on all API routes (health is skipped so uptime monitors are not
  throttled), a stricter sign-in/registration limit that only counts failed attempts, a
  one-hour password-reset limit, and a tighter limit on money-writing endpoints.
- Request bodies are capped at 1 MB, and the payment webhook keeps the raw body so its signature
  can be checked byte-for-byte.
- `trust proxy` is off unless configured, so a client cannot spoof its IP with `X-Forwarded-For`
  and dodge the rate limits.
- Secrets are read from the environment. Nothing in the repository carries a live key; the
  payment and mail settings have no defaults and the code refuses rather than inventing one.
- Passwords are hashed with bcrypt; tokens are signed and time-limited; the reset and verification
  links are single-use and signature-checked, and a tampered signature is refused with 400.

Open items that belong to the host or the client, not to this repository:

- TLS and the certificate belong to the host.
- Database access should be restricted to the API host; nothing here can enforce that.
- Dependency vulnerability scanning: `npm audit` needs the registry, which this sandbox cannot
  reach, so it has not been run here. It should run in CI where the registry is available.

## Performance

- The web app is a static build served from Pages: hashed asset filenames, so a new deploy never
  serves a stale bundle from cache.
- The API answers `/api/health` without touching the database, so an uptime check does not add
  load. A keepalive workflow already pings it every ten minutes.
- No compression middleware is installed. That is a deliberate gap to record rather than a
  silent one: it is worth adding when the API is hosted, and it changes nothing on the static
  site because Pages compresses its own responses.
- Every list endpoint is paginated, and the marketplace and inventory screens request one page at
  a time.

## Final check, measured

All numbers below were measured against the live hosts on 30 December 2026, not estimated.

**Security headers, live site** (`https://itslakshay03.github.io/dead2deal-platform/`): HTTP/2 200,
`strict-transport-security: max-age=31556952`, served through Fastly with a 600-second cache.
The static site carries no `Content-Security-Policy`, no `X-Frame-Options` and no
`X-Content-Type-Options`, because GitHub Pages does not let a project site set response headers.
A CSP for the site has to be added at a proxy or CDN in front of it, or on the client's own
domain; that is a hosting item, not something this repository can do.

**Security headers, API** (measured on the running API): `Content-Security-Policy`,
`Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Frame-Options: SAMEORIGIN`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`,
`Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`,
`X-Permitted-Cross-Domain-Policies: none`, `X-XSS-Protection: 0`, and no `X-Powered-By`. All from
`helmet`, confirmed by reading the response headers.

**CORS**: a request with `Origin: https://evil.example` was refused with
`403 {"message":"Origin https://evil.example is not allowed to call this API."}`. A request from
an allowlisted origin returned `Access-Control-Allow-Origin` for that origin with
`Access-Control-Allow-Credentials: true`.

**Rate limiting**: the limits are global, sign-in/registration (failed attempts only), password
reset (one hour), and a tighter one on money-writing endpoints. They were exercised for real
during this build: repeated scripted sign-ins produced
`429 "Too many requests. Please slow down and try again shortly."`, which is the limiter doing its
job. Health checks are exempt so an uptime monitor is never throttled.

**Where the tokens live**: the access and refresh tokens are kept in `localStorage`, not in
httpOnly cookies. That means any cross-site scripting on the page could read them. It is a real
weakness and it is recorded as one: moving to httpOnly cookies needs `SameSite=None; Secure`,
CORS credentials on a single named origin, and a change to how the SPA rehydrates a session. It
was not done in this pass because it is a session-model change, not a demo-blocking fix, and
doing it half-way would be worse than the current, understood state.

**Secrets in the browser bundle**: the deployed bundle was downloaded and searched. Only one
build-time variable is exposed, `VITE_API_BASE_URL`. No key, token, connection string or private
key pattern was found in it, and the server's secrets never enter the client build because they
are read from the server's environment.

**Performance, measured**:
- Live site: TTFB 40-58 ms over three requests, 1.5 KB of HTML, then the bundle.
- JavaScript shipped: 408 KB total across the two entry chunks (346 KB main, 62 KB settings),
  with route-level code splitting for every page.
- Hosted API (`https://dead2deal-api.onrender.com/api`): `/api/health` 232-718 ms and
  `/api/products?limit=12` 243-309 ms over repeated calls. The first call after idle is the slow
  one; that is the host's cold start, not the code.
- Local API: `/api/health` under 1.4 ms, which is the code's own cost without the network.
