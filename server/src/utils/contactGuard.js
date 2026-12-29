/**
 * contactGuard.js — Server-side
 *
 * Detects contact information or direct-communication references in
 * buyer/seller message fields. Enforced at the API layer so the
 * restriction cannot be bypassed by sending requests directly.
 *
 * Admins are NOT subject to these restrictions (enforce at the call site).
 */

const PATTERNS = [
  // Phone numbers: Indian mobile (10 digits), with or without +91 / 0 prefix
  { regex: /(\+?91[\s\-]?)?[6-9]\d{9}/, label: 'phone number' },
  // Generic international phone: +XX or 00XX followed by digits
  { regex: /(\+|00)\d{1,3}[\s\-]?\d{4,}/, label: 'phone number' },
  // Email address
  { regex: /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/, label: 'email address' },
  // WhatsApp references
  { regex: /whatsapp/i, label: 'WhatsApp contact' },
  // Telegram references
  { regex: /telegram|t\.me\//i, label: 'Telegram contact' },
  // Instagram references
  { regex: /instagram\.com|insta\.com/i, label: 'Instagram link' },
  // External chat links
  { regex: /https?:\/\/(wa\.me|chat\.whatsapp|t\.me|tele\.me)/i, label: 'external chat link' },
  // Generic "contact me at <digits>" fallback
  { regex: /\b(call|text|ring|reach|contact|dm)\s+(me|us)\s+(at|on|via)?\s*[\d+]/i, label: 'direct contact request' },
];

/**
 * Checks a message string for any contact-info patterns.
 *
 * @param {string} text  The message to check.
 * @returns {{ blocked: boolean, reason: string | null }}
 */
export function checkContactGuard(text) {
  if (!text || typeof text !== 'string') return { blocked: false, reason: null };

  for (const { regex, label } of PATTERNS) {
    if (regex.test(text)) {
      return {
        blocked: true,
        reason: `Direct contact details (${label}) are not permitted in messages. All communication must stay within the Dead2Deal platform.`,
      };
    }
  }

  return { blocked: false, reason: null };
}
