/**
 * The only shape a user is allowed to leave the API in.
 *
 * passwordHash is a bcrypt digest, and a digest in a response is a password cracker's head
 * start: it does not belong in any payload, including one an admin reads. Every relation that
 * embeds a user selects these fields instead of `true`, and a response filter strips the
 * password fields anyway, so a relation added later cannot quietly reintroduce the leak.
 */
export const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  firstName: true,
  lastName: true,
  phone: true,
  role: true,
  status: true,
  companyId: true,
  createdAt: true,
  updatedAt: true,
};

const SECRET_KEYS = new Set(['passwordHash', 'password', 'totpSecret', 'refreshTokenHash', 'tokenHash']);

/**
 * Deep copy of a response body with secret-bearing keys removed at any depth.
 *
 * Only plain objects and arrays are rebuilt. Anything else - a Prisma Decimal, a Date, a Buffer -
 * is passed through untouched, because rebuilding one through Object.entries destroys it: a
 * Decimal became {d,e,s} and serialised as an object, so every money field in the API read as
 * NaN to a client that did Number(field).
 */
export function stripSecrets(value, seen = new WeakSet()) {
  if (Array.isArray(value)) return value.map((v) => stripSecrets(v, seen));
  if (!value || typeof value !== 'object') return value;
  // A Prisma Decimal is the platform's money type. It serialises to a JSON string, so a client
  // that does Number(total) or total * 1.18 gets a string concatenation or NaN depending on the
  // operation. Money leaves the API as a JSON number: every amount here is Decimal(14,2), far
  // inside the range a double represents exactly.
  if (typeof value.toNumber === 'function') return value.toNumber();
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  if (seen.has(value)) return value;
  seen.add(value);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (SECRET_KEYS.has(k)) continue;
    out[k] = stripSecrets(v, seen);
  }
  return out;
}

export default PUBLIC_USER_SELECT;
