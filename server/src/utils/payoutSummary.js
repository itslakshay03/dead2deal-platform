/**
 * The seller's settlement account, as the operations desk is allowed to see it.
 *
 * The account number is stored in full because a payout is made from it, and it is returned in
 * full only to the seller who owns it. Everyone else gets the last four digits, which is enough
 * to check a transfer against a bank statement and not enough to move money. The same rule
 * applies to the UPI handle: the bank part is shown, the name part is masked.
 */

/** The last four digits, which is what a bank statement shows. */
export function maskAccountNumber(value) {
  const number = String(value ?? '').trim();
  if (!number) return null;
  if (number.length <= 4) return '*'.repeat(number.length);
  return `${'*'.repeat(4)}${number.slice(-4)}`;
}

/** name@bank becomes na****@bank: the payer is recognisable, the handle is not usable. */
export function maskUpiId(value) {
  const upi = String(value ?? '').trim();
  if (!upi) return null;
  const at = upi.lastIndexOf('@');
  if (at <= 0) return '*'.repeat(Math.min(upi.length, 6));
  const local = upi.slice(0, at);
  const bank = upi.slice(at + 1);
  const head = local.slice(0, 2);
  const stars = '*'.repeat(Math.max(2, Math.min(6, local.length - head.length)));
  return `${head}${stars}@${bank}`;
}

/**
 * What an operator may be told about a company's settlement account.
 *
 * `onFile` is the answer to the question the desk actually asks before a payout run: is there an
 * account to pay into at all. An account with neither a number nor a UPI handle is not one.
 */
export function payoutSummary(company) {
  if (!company) {
    return { onFile: false, accountHolder: null, accountNumber: null, ifsc: null, upiId: null, updatedAt: null };
  }
  const accountNumber = maskAccountNumber(company.payoutAccountNumber);
  const upiId = maskUpiId(company.payoutUpiId);
  return {
    onFile: Boolean(accountNumber || upiId),
    accountHolder: company.payoutAccountHolder || null,
    accountNumber,
    ifsc: company.payoutIfsc || null,
    upiId,
    updatedAt: company.payoutUpdatedAt || null,
  };
}

/**
 * A company row with the settlement account removed.
 *
 * Used wherever an admin response carries a company: the masked summary goes in `payout` and the
 * stored values stay in the database. The seller's own endpoints are untouched and still return
 * the full number to its owner.
 */
export function withoutPayoutDetails(company) {
  if (!company) return company;
  const {
    payoutAccountHolder,
    payoutAccountNumber,
    payoutIfsc,
    payoutUpiId,
    payoutUpdatedAt,
    ...rest
  } = company;
  return rest;
}

export default payoutSummary;
