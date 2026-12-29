# Dead2Deal Database Setup

The hardened PostgreSQL schema and initial migration are ready. The migration was generated offline because PostgreSQL was not reachable at `localhost:5432` during implementation.

## What the initial migration provides

- Canonical `passwordHash`, `companyName`, and `gstin` fields (legacy duplicates removed).
- SHA-256 refresh-token hashes; raw refresh tokens are not persisted.
- Exact `DECIMAL(14,2)` columns for inventory prices, RFQs, offers, and orders.
- JSONB columns for inventory images, seller intelligence, offer history, and audit metadata.
- Unique email, GSTIN, refresh-token hash, order/offer, and seller/SKU constraints.
- Positive quantity and monetary-value check constraints.
- Restrictive foreign keys protecting inventory and transaction history from accidental deletion.
- Correct user-to-company membership relation.

## Apply to a new local database

1. Start PostgreSQL and create a database named `dead2deal`.
2. Copy `server/.env.example` to `server/.env` and set a real `DATABASE_URL` and unique JWT secrets.
3. From `server/`, run:

```powershell
npm.cmd install
npm.cmd run prisma:generate
npm.cmd run prisma:deploy
npm.cmd run prisma:seed
npm.cmd run prisma:status
```

4. Start the API from the repository root and check the provider:

```powershell
npm.cmd run server
```

`GET http://localhost:5000/api/health` should report `database: "postgresql"`. If it reports `memory-fallback`, PostgreSQL is still unavailable or the connection string is incorrect.

## Important migration note

The included migration is an initial migration intended for a new database. If an existing PostgreSQL database already contains Dead2Deal tables or real data, do not apply it directly. First back up that database and create a data-preserving baseline/migration from its current schema.
