import {
  updateProfileSchema,
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/authValidator.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  verifyAccessToken,
} from '../utils/jwt.js';
import { setSessionCookies, clearSessionCookies, readCookie, REFRESH_COOKIE, ACCESS_COOKIE } from '../utils/sessionCookies.js';
import { db } from '../config/db.js';
import { userRepository } from '../repositories/userRepository.js';
import { passwordResetService } from '../services/passwordResetService.js';
import { sendPasswordResetEmail, sendEmailVerificationEmail, isMailConfigured } from '../utils/mailer.js';
import { emailVerificationService } from '../services/emailVerificationService.js';
import { env } from '../config/env.js';
import { recordAccountFailure, clearAccountFailures } from '../middleware/rateLimiters.js';


/**
 * The company as the app reads it, from either a Company row or a { id, name } summary.
 * Both keys carry the business name so no caller has to know which endpoint answered.
 */
function publicCompany(company) {
  if (!company) return null;
  const name = company.companyName || company.name || company.legalName || null;
  // city and state are the account's own address, given at sign-up: without them the profile
  // could not show where the business is, and printed a location the account never had.
  return {
    id: company.id,
    name,
    companyName: name,
    city: company.city || null,
    state: company.state || null,
  };
}

/**
 * Register a new BUYER or SELLER.
 * ADMIN registration is strictly disallowed.
 */
export async function register(req, res, next) {
  try {
    const validatedData = registerSchema.parse(req.body);

    // Extra safeguard against ADMIN registration
    if (validatedData.role === 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Public registration for ADMIN role is strictly forbidden.',
      });
    }

    // Check existing email
    const existingUser = await userRepository.findByEmail(validatedData.email);

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in or use another email.',
      });
    }

    // Create Company if details provided
    let company = null;
    if (validatedData.companyName) {
      company = await userRepository.createCompany({
        companyName: validatedData.companyName,
        gstin: validatedData.companyGst || null,
        city: validatedData.companyCity || null,
        state: validatedData.companyState || null,
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(validatedData.password);

    // Create user
    const newUser = await userRepository.create({
      email: validatedData.email,
      passwordHash: hashedPassword,
      name: validatedData.name,
      phone: validatedData.phone || null,
      role: validatedData.role,
      status: 'ACTIVE',
      companyId: company ? company.id : null,
    });

    // Generate JWTs
    const tokenPayload = {
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
      name: newUser.name,
      companyId: newUser.companyId,
      // The version this token belongs to. Signing out raises it, which retires this token.
      tokenVersion: newUser.tokenVersion || 0,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken({ id: newUser.id, email: newUser.email, role: newUser.role });

    // Store refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await userRepository.createRefreshToken({
      token: refreshToken,
      userId: newUser.id,
      expiresAt,
    });

    // Ask the new account to confirm its address. Registration succeeds either way; the account
    // simply stays unverified until the link is used, and the response says whether mail could
    // actually leave this server.
    let verificationDelivery = { configured: isMailConfigured(), sent: false, note: null };
    try {
      const issued = emailVerificationService.issue(newUser.id);
      const verifyUrl = `${env.CLIENT_URL.replace(/\/+$/, '')}/verify-email?token=${encodeURIComponent(issued.token)}`;
      const delivery = await sendEmailVerificationEmail({ to: newUser.email, name: newUser.name, verifyUrl, expiresAt: issued.expiresAt });
      verificationDelivery = {
        configured: isMailConfigured(),
        sent: Boolean(delivery?.delivered),
        note: isMailConfigured() ? null : 'Email delivery is not set up on this server yet, so the confirmation link was written to the server log instead of being sent.',
      };
    } catch (mailError) {
      console.error('❌ Failed to send the email verification mail:', mailError.message);
    }

    // The browser gets its session in httpOnly cookies; the body still carries the tokens for
    // scripts and non-browser clients that have no cookie jar.
    setSessionCookies(req, res, { accessToken, refreshToken });

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        phone: newUser.phone,
        role: newUser.role,
        status: newUser.status,
        company: publicCompany(company),
      },
      accessToken,
      refreshToken,
      emailVerification: verificationDelivery,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Login user (SELLER, BUYER, or ADMIN via proper portal).
 */
export async function login(req, res, next) {
  try {
    const validatedData = loginSchema.parse(req.body);
    const { email, password, portal } = validatedData;

    // Lookup user
    const user = await userRepository.findByEmail(email, { includeCompany: true });

    if (!user) {
      recordAccountFailure(email);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      recordAccountFailure(email);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // A correct password clears the account's failure count, so a person who mistyped twice
    // and then got it right starts clean.
    clearAccountFailures(email);

    // Check account status
    if (user.status === 'SUSPENDED') {
      return res.status(403).json({
        success: false,
        message: 'Account has been suspended. Please contact platform support.',
      });
    }

    // Separate Admin flow validation (from Phase 17)
    if (portal === 'admin') {
      if (user.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. The Admin Portal is restricted to authorized platform administrators only.',
        });
      }
    } else {
      // Regular login portal
      if (user.role === 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Administrator accounts must sign in via the dedicated Admin Portal at /admin-login.',
        });
      }
    }

    // Generate JWTs
    const tokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      companyId: user.companyId,
      tokenVersion: user.tokenVersion || 0,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken({ id: user.id, email: user.email, role: user.role });

    // Store refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await userRepository.createRefreshToken({
      token: refreshToken,
      userId: user.id,
      expiresAt,
    });

    setSessionCookies(req, res, { accessToken, refreshToken });

    res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      user: {
        id: user.id,
        email: user.email,
        name: user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        phone: user.phone,
        role: user.role,
        status: user.status,
        company: publicCompany(user.company),
      },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Logout and invalidate refresh token.
 */
export async function logout(req, res, next) {
  try {
    const refreshToken = req.body?.refreshToken || readCookie(req, REFRESH_COOKIE);
    if (refreshToken) {
      await userRepository.deleteRefreshToken(refreshToken).catch(() => null);
    }

    // An access token is a signed claim that stays valid until it expires, so deleting the refresh
    // token alone left a signed-out session working for up to fifteen more minutes. The cutoff is
    // written for the account the token names, and every token issued before it is refused.
    const accessToken = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.split(' ')[1]
      : readCookie(req, ACCESS_COOKIE);
    if (accessToken) {
      try {
        const decoded = verifyAccessToken(accessToken);
        if (decoded?.id) {
          await db.user
            .update({ where: { id: decoded.id }, data: { tokenVersion: { increment: 1 } } })
            .catch(() => null);
        }
      } catch {
        // An expired or unreadable token names no session, so there is nothing to end.
      }
    }

    clearSessionCookies(req, res);

    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get current authenticated user profile.
 */
/**
 * PATCH /auth/me - a person editing their own name or phone number.
 *
 * Only what a person owns: email is the sign-in identity and changes through its own verification
 * flow, and a GSTIN goes through company verification.
 */
export async function updateMe(req, res, next) {
  try {
    const parsed = updateProfileSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Those details cannot be saved.',
        errors: parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
      });
    }
    const user = await userRepository.update(req.user.id, parsed.data);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }
    res.status(200).json({ success: true, user });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const { company, ...account } = req.user || {};
    res.status(200).json({
      success: true,
      // The same company shape login sends. requireAuth loads the whole company row, whose name
      // field is companyName, so a client reading .name found nothing and showed "no company".
      user: { ...account, company: publicCompany(company) },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Refresh access token using a valid refresh token.
 */
export async function refreshToken(req, res, next) {
  try {
    // The browser has no refresh token in its body: it is in an httpOnly cookie. A body token is
    // still accepted for scripts and other non-browser clients, but the cookie is the normal path,
    // so the schema is only consulted when one is present.
    const bodyToken = req.body?.refreshToken ? refreshTokenSchema.parse(req.body).refreshToken : null;
    const refreshToken = bodyToken || readCookie(req, REFRESH_COOKIE);
    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'No session to refresh. Sign in again.' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token.',
      });
    }

    // Verify token exists in database
    const storedToken = await userRepository.findRefreshToken(refreshToken);

    if (!storedToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token revoked or expired.',
      });
    }

    // Verify user is still active
    const user = await userRepository.findById(decoded.id, { includeCompany: true });

    if (!user || user.status === 'SUSPENDED') {
      return res.status(401).json({
        success: false,
        message: 'User account is inactive or suspended.',
      });
    }

    // Generate new access token
    const tokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      companyId: user.companyId,
      tokenVersion: user.tokenVersion || 0,
    };

    const newAccessToken = generateAccessToken(tokenPayload);

    // Rotation: the token that was just used is retired and a fresh one takes its place. A refresh
    // token that kept working until it expired could be replayed by anyone who copied it, and a
    // copy left no trace. The old one is revoked here, so the copy stops working the moment the
    // real session refreshes.
    const rotatedRefreshToken = generateRefreshToken({ id: user.id, email: user.email, role: user.role });
    const rotatedExpiresAt = new Date();
    rotatedExpiresAt.setDate(rotatedExpiresAt.getDate() + 7);
    await userRepository.deleteRefreshToken(refreshToken).catch(() => null);
    await userRepository.createRefreshToken({
      token: rotatedRefreshToken,
      userId: user.id,
      expiresAt: rotatedExpiresAt,
    });

    setSessionCookies(req, res, { accessToken: newAccessToken, refreshToken: rotatedRefreshToken });

    res.status(200).json({
      success: true,
      accessToken: newAccessToken,
      refreshToken: rotatedRefreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        role: user.role,
        company: publicCompany(user.company),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Request a password reset link.
 *
 * Always answers the same way, whether or not the address belongs to an account, so this
 * endpoint cannot be used to find out who is registered.
 */
export async function forgotPassword(req, res, next) {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const genericMessage = 'If that email is registered on Dead2Deal, a password reset link is on its way.';
    let mailDelivered = false;

    const user = await userRepository.findByEmail(email);

    if (user && user.status !== 'SUSPENDED') {
      const { token, expiresAt } = await passwordResetService.issue(user.id);
      const resetUrl = `${env.CLIENT_URL.replace(/\/+$/, '')}/reset-password?token=${encodeURIComponent(token)}`;

      try {
        const delivery = await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl, expiresAt });
        mailDelivered = Boolean(delivery?.delivered);
      } catch (mailError) {
        // The response stays generic about the account; the failure is logged for operators.
        console.error('❌ Failed to send password reset email:', mailError.message);
      }
    }

    // Whether this server can send mail is a property of the server, not of the account, so
    // saying so reveals nothing about who has an account here. A visitor told "a link is on its
    // way" when no mail can leave the building has been lied to.
    return res.status(200).json({
      success: true,
      message: genericMessage,
      delivery: {
        configured: isMailConfigured(),
        // `sent` is left out when mail is configured: true for a registered address and false for
        // an unknown one is an account-existence oracle anyone can query.
        ...(isMailConfigured() ? {} : { sent: mailDelivered }),
        note: isMailConfigured()
          ? null
          : 'Email delivery is not set up on this server yet, so no email was sent. The reset link was written to the server log instead. The platform owner needs to configure SMTP before this can reach a real inbox.',
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Set a new password using a reset token from the email.
 */
export async function resetPassword(req, res, next) {
  try {
    const { token, password } = resetPasswordSchema.parse(req.body);

    const user = await passwordResetService.consume(token, password);

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link is invalid or has expired. Please request a new one.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Password updated. Please sign in with your new password.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Confirm an email address from the link sent at signup (or resent later).
 */
export async function verifyEmail(req, res, next) {
  try {
    const { token } = req.body || {};
    const result = await emailVerificationService.verify(token);

    if (!result.ok) {
      const message = result.reason === 'expired'
        ? 'This confirmation link has expired. Sign in and ask for a new one.'
        : 'This confirmation link is not valid.';
      return res.status(400).json({ success: false, message });
    }

    return res.status(200).json({
      success: true,
      alreadyVerified: Boolean(result.alreadyVerified),
      message: result.alreadyVerified
        ? 'This address was already confirmed.'
        : 'Email address confirmed.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Send the confirmation link again. Requires a signed-in account, so it cannot be used to post
 * mail at arbitrary addresses.
 */
export async function resendVerificationEmail(req, res, next) {
  try {
    const verified = await emailVerificationService.isVerified(req.user.id);
    if (verified) {
      return res.status(200).json({ success: true, alreadyVerified: true, message: 'This email address is already confirmed.' });
    }

    const user = await userRepository.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'Account not found.' });

    const issued = emailVerificationService.issue(user.id);
    const verifyUrl = `${env.CLIENT_URL.replace(/\/+$/, '')}/verify-email?token=${encodeURIComponent(issued.token)}`;

    let delivery = { configured: isMailConfigured(), sent: false, note: null };
    try {
      const sent = await sendEmailVerificationEmail({ to: user.email, name: user.name, verifyUrl, expiresAt: issued.expiresAt });
      delivery = {
        configured: isMailConfigured(),
        sent: Boolean(sent?.delivered),
        note: isMailConfigured() ? null : 'Email delivery is not set up on this server yet, so the confirmation link was written to the server log instead of being sent.',
      };
    } catch (mailError) {
      console.error('❌ Failed to resend the email verification mail:', mailError.message);
    }

    return res.status(200).json({ success: true, alreadyVerified: false, delivery, message: 'A new confirmation link has been prepared.' });
  } catch (err) {
    next(err);
  }
}

/**
 * Whether this account's email is confirmed, for the banner that asks people to confirm it.
 */
export async function getEmailVerificationState(req, res, next) {
  try {
    const verified = await emailVerificationService.isVerified(req.user.id);
    return res.status(200).json({ success: true, verified, mailConfigured: isMailConfigured() });
  } catch (err) {
    next(err);
  }
}
