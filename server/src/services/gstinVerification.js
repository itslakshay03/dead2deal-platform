import { validateGstin } from '../utils/gstin.js';
import { db } from '../config/db.js';
import { sendVerificationEmail } from '../utils/mailer.js';
import notificationRepository from '../repositories/notificationRepository.js';

/** Mail and in-app notice, best effort: a mail failure must never undo a decision. */
async function notifyCompany({ companyId, stage, note }) {
  try {
    const company = await db.company.findUnique({
      where: { id: companyId },
      include: { members: { select: { id: true, email: true, name: true } } },
    });
    if (!company) return;
    await Promise.all(
      (company.members || []).map(async (member) => {
        await sendVerificationEmail({
          to: member.email,
          name: member.name,
          companyName: company.companyName,
          stage,
          note,
        }).catch(() => null);
        // A seller who submits a rejected number twice got two identical notices stacked on the
        // bell. One open notice per outcome is enough; a repeat says nothing new.
        const duplicate = await db.notification
          .findFirst({
            where: {
              userId: member.id,
              type: `GSTIN_${String(stage).toUpperCase()}`,
              message:
                stage === 'verified'
                  ? `${company.companyName} is now verified.`
                  : stage === 'rejected' || stage === 'mismatch'
                    ? `Your GSTIN could not be verified.${note ? ` ${note}` : ''}`
                    : 'Your GSTIN is with our team for verification.',
              createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
            },
            select: { id: true },
          })
          .catch(() => null);
        if (duplicate) return;
        await notificationRepository
          .create({
            userId: member.id,
            type: `GSTIN_${String(stage).toUpperCase()}`,
            title:
              stage === 'verified'
                ? 'Business verified'
                : stage === 'rejected' || stage === 'mismatch'
                  ? 'GSTIN needs attention'
                  : 'GSTIN submitted',
            message:
              stage === 'verified'
                ? `${company.companyName} is now verified.`
                : stage === 'rejected' || stage === 'mismatch'
                  ? `Your GSTIN could not be verified.${note ? ` ${note}` : ''}`
                  : 'Your GSTIN is with our team for verification.',
          })
          .catch(() => null);
      })
    );
  } catch {
    // Never let a notification failure change the verification outcome.
  }
}

/**
 * GSTIN verification.
 *
 * What this can honestly do today, and what it cannot:
 *
 * - Offline: the 15-character format and the checksum character are validated for real.
 *   A bad checksum is a hard reject, no provider needed.
 * - Online: a GSTN provider or API subscription. Without one configured, a submission is
 *   recorded as PENDING and waits for a human to check it against the GST portal. The
 *   platform never says "verified" on its own; only a provider result or an admin decision
 *   can move a company to VERIFIED.
 */
export function providerConfigured() {
  return Boolean(process.env.GSTIN_PROVIDER && process.env.GSTIN_PROVIDER !== 'manual');
}

/** Provider adapter. The manual driver never claims a verification it did not perform. */
export async function checkWithProvider({ gstin, legalName }) {
  const provider = process.env.GSTIN_PROVIDER || 'manual';

  if (provider === 'manual') {
    return {
      provider: 'manual',
      status: 'PENDING',
      detail: {
        note: 'No GSTN provider is configured. This GSTIN is queued for manual verification against the GST portal.',
        submittedLegalName: legalName || null,
      },
    };
  }

  // A real provider is configured. Until its client is wired in, refusing loudly beats
  // pretending: a made-up result here would be a legal claim about someone's tax status.
  throw Object.assign(
    new Error(`GSTIN provider "${provider}" is configured but its client is not implemented yet.`),
    { statusCode: 501 }
  );
}

export async function submitGstin({ companyId, gstin, legalName, actorId }) {
  const check = validateGstin(gstin);
  const now = new Date();

  if (!check.valid) {
    // A number that fails its own checksum is not stored as the company's GSTIN: keeping a
    // bad value would collide with a real company's unique number and mislead later reads.
    const company = await db.company.update({
      where: { id: companyId },
      data: {
        gstin: null,
        gstinLegalName: legalName || null,
        gstinStatus: 'MISMATCH',
        isVerified: false,
        gstinCheckedAt: now,
        gstinRawResult: { valid: false, reason: check.reason, source: 'offline-checksum' },
      },
    });
    await notifyCompany({ companyId, stage: 'mismatch', note: check.reason });
    return { company, result: { valid: false, status: 'MISMATCH', reason: check.reason } };
  }

  const normalised = String(gstin).trim().toUpperCase();
  const providerResult = await checkWithProvider({ gstin: normalised, legalName });

  // The same GSTIN on two companies is either a data-entry mistake or a fraud signal.
  // Either way it is refused and surfaced, not silently overwritten.
  const taken = await db.company.findUnique({ where: { gstin: normalised } });
  if (taken && taken.id !== companyId) {
    throw Object.assign(
      new Error('This GSTIN is already registered to another company on Dead2Deal.'),
      { statusCode: 409, code: 'GSTIN_ALREADY_REGISTERED' }
    );
  }

  let company;
  try {
    company = await db.company.update({
    where: { id: companyId },
    data: {
      gstin: normalised,
      gstinLegalName: legalName || null,
      gstinStatus: providerResult.status,
      // Verification is never granted by a submission; only by a provider result or an admin.
      isVerified: providerResult.status === 'VERIFIED',
      gstinCheckedAt: now,
      gstinRawResult: { ...providerResult, submittedBy: actorId, submittedAt: now.toISOString() },
    },
    });
  } catch (err) {
    if (err.code === 'P2002') {
      throw Object.assign(
        new Error('This GSTIN is already registered to another company on Dead2Deal.'),
        { statusCode: 409, code: 'GSTIN_ALREADY_REGISTERED' }
      );
    }
    throw err;
  }

  await notifyCompany({ companyId, stage: providerResult.status === 'VERIFIED' ? 'verified' : 'submitted' });
  return { company, result: { valid: true, status: providerResult.status, provider: providerResult.provider } };
}

export async function reviewGstin({ companyId, decision, note, adminId }) {
  if (!['VERIFIED', 'REJECTED', 'MISMATCH'].includes(decision)) {
    throw Object.assign(new Error('Decision must be VERIFIED, REJECTED or MISMATCH.'), { statusCode: 400 });
  }
  const company = await db.company.findUnique({ where: { id: companyId } });
  if (!company) throw Object.assign(new Error('Company not found.'), { statusCode: 404 });
  if (!company.gstin) {
    throw Object.assign(new Error('This company has not submitted a GSTIN yet.'), { statusCode: 409 });
  }

  const updated = await db.company.update({
    where: { id: companyId },
    data: {
      gstinStatus: decision,
      isVerified: decision === 'VERIFIED',
      gstinCheckedAt: new Date(),
      gstinRawResult: {
        ...(company.gstinRawResult || {}),
        adminReview: { decision, note: note || null, adminId, at: new Date().toISOString() },
      },
    },
  });

  await db.auditLog.create({
    data: {
      adminUserId: adminId,
      action: `GSTIN_${decision}`,
      entityType: 'Company',
      entityId: companyId,
      metadata: { note: note || null, gstin: updated.gstin },
    },
  }).catch(() => null);

  await notifyCompany({ companyId, stage: decision === 'VERIFIED' ? 'verified' : 'rejected', note });
  return updated;
}

export async function getCompanyForUser(userId) {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: { company: true },
  });
  return user?.company || null;
}
