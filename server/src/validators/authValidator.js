import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address').trim().toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  name: z.string().min(2, 'Name must be at least 2 characters long').trim(),
  phone: z.string().optional(),
  role: z.enum(['BUYER', 'SELLER'], {
    errorMap: () => ({
      message: 'Role must be either BUYER or SELLER. Public registration for ADMIN role is strictly forbidden.',
    }),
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
  token: z.string().min(20, 'Reset token is required'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});
