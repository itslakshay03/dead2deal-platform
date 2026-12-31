/**
 * Removes rows whose owner no longer exists.
 *
 * Deleting a test account straight from the database (as the probe cleanups do) leaves its
 * notifications, RFQs and listings behind: the admin notifications screen then lists events whose
 * subject cannot be opened. The admin delete endpoint cleans up after itself; this is for rows that
 * were removed some other way. Run it with DATABASE_URL set.
 */
import { db } from '../src/config/db.js';

const orphans = {
  notification: 'userId',
  rfq: 'buyerId',
  offer: 'senderId',
  cartItem: 'userId',
  wishlistItem: 'userId',
};

let removed = 0;
for (const [model, field] of Object.entries(orphans)) {
  const table = db[model];
  if (!table) continue;
  const rows = await table.findMany({ select: { id: true, [field]: true } });
  const ids = [...new Set(rows.map((r) => r[field]).filter(Boolean))];
  const existing = await db.user.findMany({ where: { id: { in: ids } }, select: { id: true } });
  const alive = new Set(existing.map((u) => u.id));
  const stale = rows.filter((r) => r[field] && !alive.has(r[field])).map((r) => r.id);
  if (stale.length) {
    const result = await table.deleteMany({ where: { id: { in: stale } } });
    console.log(`${model}: removed ${result.count} orphaned row(s)`);
    removed += result.count;
  } else {
    console.log(`${model}: none`);
  }
}
// Notifications about an entity that no longer exists: the message names it as "#<id prefix>", so
// a notification whose every reference is dead is a notice about a deleted order or RFQ.
const notifications = await db.notification.findMany({ select: { id: true, message: true } });
const orderIds = (await db.order.findMany({ select: { id: true } })).map((r) => r.id);
const rfqIds = (await db.rfq.findMany({ select: { id: true } })).map((r) => r.id);
const allIds = [...orderIds, ...rfqIds];
const staleNotifications = notifications.filter((row) => {
  const tokens = String(row.message || '').match(/#([a-z0-9]{6,})/g) || [];
  if (!tokens.length) return false;
  return tokens.every((token) => {
    const id = token.slice(1);
    return !allIds.some((candidate) => candidate.startsWith(id));
  });
});
if (staleNotifications.length) {
  const result = await db.notification.deleteMany({ where: { id: { in: staleNotifications.map((r) => r.id) } } });
  console.log(`notification: removed ${result.count} about deleted records`);
  removed += result.count;
} else {
  console.log('notification: no references to deleted records');
}

console.log(`total removed: ${removed}`);
await db.$disconnect();
