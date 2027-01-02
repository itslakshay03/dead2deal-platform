import { z } from 'zod';
import { plainText, optionalPlainText } from './sanitize.js';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address').trim().toLowerCase(),
  // The sign-up screen asks for 8; the API used to accept 6, so a 6-character password
  // created through the API was weaker than the product said it was.
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  name: z.string().min(2, 'Name must be at least 2 characters long').max(120, 'Name cannot be longer than 120 characters').trim(),
  phone: z.string().optional(),
  role: z.enum(['BUYER', 'SELLER'], {
    error: 'Role must be either BUYER or SELLER. Public registration for ADMIN role is strictly forbidden.',
  }),
  companyName: z.string().optional(),
  companyGst: z.string().optional(),
  companyCity: z.string().optional(),
  companyState: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address').trim().toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  portal: z.enum(['portal', 'admin']).optional(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address').trim().toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20, 'This reset link is invalid or has expired. Request a new reset email.'),
  // The sign-up screen asks for 8; the API used to accept 6, so a 6-character password
  // created through the API was weaker than the product said it was.
  password: z.string().min(8, 'Password must be at least 8 characters long'),
});

/**
 * What a person may change about their own account.
 *
 * Name and phone only. Email is the sign-in identity and carries a verification link, and a GSTIN
 * goes through the company verification path, so neither is edited here.
 */
const namedField = (max, label) =>
  plainText(max, label).refine((v) => v.length > 0, { message: `${label} cannot be blank.` });

export const updateProfileSchema = z
  .object({
    // A blank name used to save: the value was trimmed and capped but nothing asked for a value,
    // so the account could end up with no name at all and every email and invoice read "Hi ,".
    name: namedField(80, 'Name').optional(),
    firstName: namedField(60, 'First name').optional(),
    lastName: namedField(60, 'Last name').optional(),
    phone: z.string().trim().max(20, 'Phone must be 20 characters or fewer.').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to change.' });
