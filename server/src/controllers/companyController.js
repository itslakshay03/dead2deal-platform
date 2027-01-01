import { submitGstin, getCompanyForUser } from '../services/gstinVerification.js';
import { db } from '../config/db.js';

const fail = (res, err) =>
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message,
    ...(err.code ? { code: err.code } : {}),
    ...(err.missing ? { missing: err.missing } : {}),
  });

/**
 * The seller's settlement account, checked before it is stored.
 *
 * The account number and the IFSC are what a payout is actually made from, so a half-filled form is
 * refused rather than stored incomplete. An all-empty submission clears the account, which is the
 * only way to remove one. The UPI ID is optional: some sellers are paid by UPI and some only by
 * bank transfer.
 */
function payoutFrom(body) {
  const keys = ['payoutAccountHolder', 'payoutAccountNumber', 'payoutIfsc', 'payoutUpiId'];
  if (!keys.some((key) => body[key] !== undefined)) return { fields: null };

  const holder = String(body.payoutAccountHolder ?? '').trim();
  const number = String(body.payoutAccountNumber ?? '').replace(/[\s-]+/g, '');
  const ifsc = String(body.payoutIfsc ?? '').trim().toUpperCase();
  const upi = String(body.payoutUpiId ?? '').trim();

  if (!holder && !number && !ifsc && !upi) {
    return {
      fields: {
        payoutAccountHolder: null,
        payoutAccountNumber: null,
        payoutIfsc: null,
        payoutUpiId: null,
        payoutUpdatedAt: new Date(),
      },
    };
  }
  if (!holder) return { error: 'Enter the name on the bank account.' };
  if (holder.length > 120) return { error: 'The account holder name cannot be longer than 120 characters.' };
  if (!/^\d{9,18}$/.test(number)) return { error: 'The account number must be 9 to 18 digits.' };
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
    return { error: 'The IFSC must be 11 characters: four letters, a zero, then six letters or digits.' };
  }
  if (upi && !/^[A-Za-z0-9._-]{2,256}@[A-Za-z]{2,64}$/.test(upi)) {
    return { error: 'That UPI ID does not look right. It looks like name@bank.' };
  }

  return {
    fields: {
      payoutAccountHolder: holder,
      payoutAccountNumber: number,
      payoutIfsc: ifsc,
      payoutUpiId: upi || null,
      payoutUpdatedAt: new Date(),
    },
  };
}

export const companyController = {
  /** GET /company - the signed-in user's company and its verification state. */
  async mine(req, res, next) {
    try {
      const company = await getCompanyForUser(req.user.id);
      res.status(200).json({ success: true, company });
    } catch (err) {
      next(err);
    }
  },

  /** POST /company/gstin - submit or correct a GSTIN. Verification is not granted here. */
  async submitGstin(req, res, next) {
    try {
      const { gstin, legalName } = req.body || {};
      if (!gstin) return res.status(400).json({ success: false, message: 'A GSTIN is required.' });
      const company = await getCompanyForUser(req.user.id);
      if (!company) {
        return res.status(409).json({
          success: false,
          message: 'Your account has no company record yet. Add the business details first.',
        });
      }
      const { company: updated, result } = await submitGstin({
        companyId: company.id,
        gstin,
        legalName,
        actorId: req.user.id,
      });
      res.status(200).json({ success: true, result, company: updated });
    } catch (err) {
      if (err.statusCode) return fail(res, err);
      next(err);
    }
  },

  /** POST /company - create or update the business details on the account. */
  async upsert(req, res, next) {
    try {
      const { companyName, city, state, pan, businessType, billingAddress, warehouseAddress, gstin, legalName } = req.body || {};
      if (companyName !== undefined && String(companyName).trim().length > 200) {
        return res.status(400).json({ success: false, message: 'A company name cannot be longer than 200 characters.' });
      }

      const existing = await getCompanyForUser(req.user.id);
      // A company name is only needed to create the record. Requiring it on every update meant a
      // form that changes one field - the profile's city, for instance - was refused with "A
      // company name is required" and nothing was saved.
      if (!existing && !companyName) {
        return res.status(400).json({ success: false, message: 'A company name is required.' });
      }
      const all = { companyName, city, state, pan, businessType, billingAddress, warehouseAddress };

      // The settlement account. These values used to have no column at all: the profile form
      // collected them and the save dropped them, so a seller's bank details were never stored.
      const payout = payoutFrom(req.body || {});
      if (payout.error) {
        return res.status(400).json({ success: false, message: payout.error });
      }
      // A field the caller did not send is left alone. The settings page saves only the business
      // name, city and state, and this update used to write null over the PAN, the warehouse
      // address, the billing address and the business type - a partial save wiped a seller's
      // tax and dispatch details.
      const data = Object.fromEntries(
        Object.entries(all)
          .filter(([, value]) => value !== undefined)
          .map(([key, value]) => [key, value === '' ? null : value])
      );
      if (payout.fields) Object.assign(data, payout.fields);

      const company = existing
        ? await db.company.update({ where: { id: existing.id }, data })
        : await db.company.create({
            data: {
              ...data,
              companyName: companyName || 'Unnamed business',
              members: { connect: { id: req.user.id } },
            },
          });

      if (!existing) {
        await db.user.update({ where: { id: req.user.id }, data: { companyId: company.id } });
      }

      // A GSTIN sent with the business details used to be dropped without a word, so a buyer who
      // filled it in on this form ended up with no GSTIN on their invoices. It goes through the
      // same verification path as the dedicated endpoint: recorded, set to PENDING, never
      // silently verified.
      let gstinResult = null;
      if (gstin) {
        const submitted = await submitGstin({
          companyId: company.id,
          gstin,
          legalName,
          actorId: req.user.id,
        });
        gstinResult = submitted.result;
        return res.status(existing ? 200 : 201).json({ success: true, company: submitted.company, gstin: gstinResult });
      }

      res.status(existing ? 200 : 201).json({ success: true, company });
    } catch (err) {
      if (err.statusCode) return fail(res, err);
      next(err);
    }
  },
};

export default companyController;
