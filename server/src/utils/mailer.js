import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter;
let resolved = false;

function getTransporter() {
  if (resolved) return transporter;
  resolved = true;

  if (!env.SMTP_HOST) {
    transporter = null;
    return transporter;
  }

  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE || env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });

  return transporter;
}

/**
 * Sends the password reset email.
 *
 * Without SMTP configured (local development) the link is printed to the server log
 * instead of being emailed, so the flow can still be tested end to end. Production
 * refuses to boot without SMTP (see config/env.js), so a link is never silently lost.
 */
/** Whether this server can actually send email right now. */
export function isMailConfigured() {
  return Boolean(env.SMTP_HOST);
}

export async function sendPasswordResetEmail({ to, name, resetUrl, expiresAt }) {
  const minutes = Math.max(1, Math.round((expiresAt.getTime() - Date.now()) / 60000));
  const subject = 'Reset your Dead2Deal password';
  const greeting = name ? `Hi ${name.split(' ')[0]},` : 'Hi,';

  const text = [
    greeting,
    '',
    'We received a request to reset the password for your Dead2Deal account.',
    `Set a new password here: ${resetUrl}`,
    '',
    `This link expires in ${minutes} minutes and can only be used once.`,
    "If you didn't ask for this, you can ignore this email; your password stays unchanged.",
    '',
    'Dead2Deal',
  ].join('\n');

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111827">
      <h2 style="font-size:20px;margin:0 0 16px">Reset your Dead2Deal password</h2>
      <p style="margin:0 0 12px">${greeting}</p>
      <p style="margin:0 0 20px">We received a request to reset the password for your Dead2Deal account.</p>
      <p style="margin:0 0 24px">
        <a href="${resetUrl}" style="background:#059669;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:600">
          Set a new password
        </a>
      </p>
      <p style="margin:0 0 8px;font-size:13px;color:#6b7280">This link expires in ${minutes} minutes and can only be used once.</p>
      <p style="margin:0 0 24px;font-size:13px;color:#6b7280">If you didn't ask for this, you can ignore this email; your password stays unchanged.</p>
      <p style="margin:0;font-size:13px;color:#9ca3af">Dead2Deal</p>
    </div>
  `;

  const mailer = getTransporter();

  if (!mailer) {
    console.warn('[mailer] SMTP is not configured, so no email was sent.');
    console.info(`[mailer] Password reset link for ${to}: ${resetUrl}`);
    return { delivered: false, previewUrl: resetUrl };
  }

  await mailer.sendMail({
    from: env.MAIL_FROM,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true };
}

/**
 * Verification mail. Sent on submission (format valid, awaiting review) and on the
 * admin's decision. A seller who submits documents and hears nothing is the complaint
 * this exists to prevent.
 */
export async function sendVerificationEmail({ to, name, companyName, stage, note }) {
  const greeting = name ? `Hi ${name},` : 'Hello,';
  const subjectByStage = {
    submitted: 'We received your GSTIN - verification is pending',
    verified: 'Your business is verified on Dead2Deal',
    rejected: 'We could not verify your GSTIN',
    mismatch: 'The GSTIN you submitted needs another look',
  };
  const bodyByStage = {
    submitted: `We have your GSTIN for ${companyName || 'your business'}. The number is well formed and is now with our team for verification against the GST portal. This usually takes one working day. Being well formed is not the same as verified: your business shows as unverified until we confirm it.`,
    verified: `${companyName || 'Your business'} is now verified on Dead2Deal. Buyers will see the verified badge on your listings, offers and profile.`,
    rejected: `We could not verify the GSTIN submitted for ${companyName || 'your business'}.${note ? ` Reason: ${note}` : ''} You can correct the number and submit it again from your company settings.`,
    mismatch: `The GSTIN submitted for ${companyName || 'your business'} does not pass our checks.${note ? ` Reason: ${note}` : ''} Please check the number and submit it again.`,
  };

  const text = [greeting, '', bodyByStage[stage] || bodyByStage.submitted, '', 'Dead2Deal'].join('\n');
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111827">
      <h2 style="font-size:20px;margin:0 0 16px">${subjectByStage[stage] || subjectByStage.submitted}</h2>
      <p style="margin:0 0 12px">${greeting}</p>
      <p style="margin:0 0 20px">${bodyByStage[stage] || bodyByStage.submitted}</p>
      <p style="margin:0;font-size:13px;color:#9ca3af">Dead2Deal</p>
    </div>
  `;

  const mailer = getTransporter();
  if (!mailer) {
    console.warn('[mailer] SMTP is not configured, so no verification email was sent.');
    return { delivered: false };
  }
  await mailer.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: subjectByStage[stage] || subjectByStage.submitted,
    text,
    html,
  });
  return { delivered: true };
}

/**
 * Verification mail for a new account's email address. Same honesty rule as the reset mail: when
 * SMTP is not configured the link goes to the server log and the caller is told nothing was sent.
 */
export async function sendEmailVerificationEmail({ to, name, verifyUrl, expiresAt }) {
  const hours = Math.max(1, Math.round((expiresAt.getTime() - Date.now()) / 3600000));
  const greeting = name ? `Hi ${name.split(' ')[0]},` : 'Hello,';

  const text = [
    greeting,
    '',
    'Confirm this is your email address for Dead2Deal:',
    verifyUrl,
    '',
    `The link expires in ${hours} hours. If you did not create an account, you can ignore this email.`,
    '',
    'Dead2Deal',
  ].join('\n');

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111827">
      <h2 style="font-size:20px;margin:0 0 16px">Confirm your email address</h2>
      <p style="margin:0 0 12px">${greeting}</p>
      <p style="margin:0 0 20px">Confirm this is your email address for Dead2Deal.</p>
      <p style="margin:0 0 24px">
        <a href="${verifyUrl}" style="background:#059669;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:600">
          Confirm email address
        </a>
      </p>
      <p style="margin:0 0 8px;font-size:13px;color:#6b7280">The link expires in ${hours} hours. If you did not create an account, you can ignore this email.</p>
      <p style="margin:0;font-size:13px;color:#9ca3af">Dead2Deal</p>
    </div>
  `;

  const mailer = getTransporter();
  if (!mailer) {
    console.warn('[mailer] SMTP is not configured, so no verification email was sent.');
    console.info(`[mailer] Email verification link for ${to}: ${verifyUrl}`);
    return { delivered: false, previewUrl: verifyUrl };
  }

  await mailer.sendMail({ from: env.MAIL_FROM, to, subject: 'Confirm your email address for Dead2Deal', text, html });
  return { delivered: true };
}
