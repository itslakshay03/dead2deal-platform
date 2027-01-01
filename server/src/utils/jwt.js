import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';

/**
 * Generates a short-lived access JWT token.
 * @param {object} payload - User claims { id, email, role, name, companyId }
 * @returns {string} Signed JWT access token
 */
export function generateAccessToken(payload) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

/**
 * Generates a long-lived refresh JWT token.
 * @param {object} payload - User claims { id, email, role }
 * @returns {string} Signed JWT refresh token
 */
export function generateRefreshToken(payload) {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    // A refresh token is stored by its hash, which is unique. Two sign-ins in the same second
    // produced the same claims and the same issue time, so the second one collided and the person
    // was told the record already existed. The id makes every token its own.
    jwtid: randomUUID(),
  });
}

/**
 * Verifies an access token.
 * @param {string} token - JWT access token
 * @returns {object} Decoded token payload
 */
export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

/**
 * Verifies a refresh token.
 * @param {string} token - JWT refresh token
 * @returns {object} Decoded token payload
 */
export function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET);
}
