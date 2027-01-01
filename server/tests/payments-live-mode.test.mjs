import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

/**
 * The demo "mark this payment captured" shortcut must not exist when real money is wired.
 *
 * In test mode POST /payments/:id/simulate builds the same signed callback the gateway would send,
 * so a checkout can be exercised end to end. In live mode it has to be refused outright: a buyer
 * who can mark their own payment captured has paid nothing while the order moves.
 *
 * The check lives in config/payments.js because the mode is read once at import; the controller
 * refuses with a 404 before it reads a payment. Both halves are proven here: the decision in this
 * process (live) and in a child process (test).
 */
// config/payments.js reads the environment once at import, and env.js refuses to load without
// these. They are placeholders: nothing in this test reaches a database or a gateway.
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/d2d_test';
process.env.JWT_SECRET = 'test-secret-not-used-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-not-used-0123456789abcdef';
process.env.PAYMENT_MODE = 'live';

const { demoPaymentShortcutAllowed, paymentsConfig } = await import('../src/config/payments.js');

test('the shortcut is refused when the gateway is live', () => {
  assert.equal(paymentsConfig.mode, 'live');
  assert.equal(demoPaymentShortcutAllowed(), false);
});

test('the shortcut is available in test mode', () => {
  const script = `
    process.env.CLIENT_URL = 'http://localhost:5173';
    process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/d2d_test';
    process.env.JWT_SECRET = 'test-secret-not-used-0123456789abcdef';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-not-used-0123456789abcdef';
    process.env.PAYMENT_MODE = 'test';
    const m = await import('./src/config/payments.js');
    process.stdout.write(String(m.demoPaymentShortcutAllowed()));
  `;
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: new URL('..', import.meta.url).pathname,
    encoding: 'utf8',
  });
  assert.equal(out.trim(), 'true');
});

test('the simulate handler refuses before it reads a payment', async () => {
  const source = await import('node:fs/promises').then((fs) =>
    fs.readFile(new URL('../src/controllers/paymentController.js', import.meta.url), 'utf8')
  );
  // The guard has to come first in the handler: a read before it would be a database call made
  // for a request that is refused.
  const handler = source.slice(source.indexOf('async simulate('));
  const guardAt = handler.indexOf('demoPaymentShortcutAllowed()');
  const readAt = handler.indexOf('db.payment.findUnique');
  assert.ok(guardAt > -1, 'simulate must consult the mode');
  assert.ok(readAt > -1, 'simulate still reads the payment in test mode');
  assert.ok(guardAt < readAt, 'the mode check must run before the payment is read');
  assert.match(handler.slice(guardAt, guardAt + 240), /status\(404\)/, 'live mode answers 404');
});
