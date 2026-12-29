import cloudinary, { assertCloudinaryConfigured } from '../config/cloudinary.js';

/**
 * Upload a single buffer to Cloudinary using upload_stream
 *
 * @param {Buffer} buffer
 * @param {Object} options - Cloudinary upload options
 * @returns {Promise<Object>} Cloudinary upload result
 */
export function uploadBufferToCloudinary(buffer, options = {}) {
  assertCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'dead2deal/products',
        resource_type: 'image',
        ...options,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve(result);
      }
    );

    uploadStream.end(buffer);
  });
}

/**
 * Delete an asset from Cloudinary
 *
 * @param {string} publicId
 * @param {string} resourceType
 * @returns {Promise<Object>}
 */
export async function deleteFromCloudinary(publicId, resourceType = 'image') {
  assertCloudinaryConfigured();
  return await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
  });
}

export const cloudinaryUploader = {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};

export default cloudinaryUploader;

