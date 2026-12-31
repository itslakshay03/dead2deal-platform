import { z } from 'zod';

/**
 * Free text that a person types and another person reads.
 *
 * The app renders text as text, so markup is not executable today - this is hygiene, not an
 * emergency. What it stops is a listing title carrying a script tag or control characters into
 * an email, a PDF or a partner's system later, and it puts a length on every field so a listing
 * cannot be used as a storage bin.
 */
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const HTML_TAG = /<\s*\/?\s*[a-zA-Z][^>]*>/;

export function plainText(max, label = 'This field') {
  return z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .refine((v) => !CONTROL_CHARS.test(v), { message: `${label} contains characters that are not allowed.` })
    .refine((v) => !HTML_TAG.test(v), { message: `${label} cannot contain HTML.` });
}

export function optionalPlainText(max, label = 'This field') {
  return plainText(max, label).optional();
}

export default plainText;
