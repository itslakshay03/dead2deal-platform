import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

/**
 * Check if Cloudinary credentials are fully provided and configured.
 */
export function isCloudinaryConfigured() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY || env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET || env.CLOUDINARY_API_SECRET;

  return Boolean(cloudName && apiKey && apiSecret);
}

// Configure Cloudinary SDK instance if credentials exist
if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Asserts that Cloudinary is configured before attempting cloud operations.
 * Fails safely with a clear, informative error instead of silent failure.
 */
export function assertCloudinaryConfigured() {
  if (!isCloudinaryConfigured()) {
    const error = new Error(
      'Cloud storage service is not configured. Missing required CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET environment variables.'
    );
    error.statusCode = 503;
    error.code = 'STORAGE_NOT_CONFIGURED';
    throw error;
  }
}

export default cloudinary;

