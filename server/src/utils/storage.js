import path from 'node:path';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';
import { cloudinaryUploader } from './cloudinaryUploader.js';

/**
 * Where product images live.
 *
 * - production: Cloudinary (env.js refuses to boot without its credentials).
 * - development: a local folder served from /uploads, so the upload flow can be exercised
 *   end to end before the client's Cloudinary account exists.
 *
 * Either driver returns a real URL that can be fetched, or throws. There is no third mode
 * where an upload "succeeds" without storing anything.
 */
const LOCAL_DIR = env.LOCAL_UPLOAD_DIR || path.join(process.cwd(), 'uploads');

export const storageDriver = isCloudinaryConfigured() ? 'cloudinary' : 'local';

const safeName = (name) => String(name || 'image').replace(/[^a-zA-Z0-9._-]/g, '-').slice(-60);

export const storage = {
  driver: storageDriver,

  async uploadBuffer(buffer, { originalName, mimeType } = {}) {
    if (storageDriver === 'cloudinary') {
      const result = await cloudinaryUploader.uploadBufferToCloudinary(buffer, {
        folder: 'dead2deal/products',
        resource_type: 'image',
      });
      return { publicId: result.public_id, secureUrl: result.secure_url, driver: 'cloudinary' };
    }

    if (env.NODE_ENV === 'production') {
      throw new Error('No storage driver configured for production.');
    }

    await mkdir(LOCAL_DIR, { recursive: true });
    const fileName = `${randomUUID()}-${safeName(originalName)}`;
    await writeFile(path.join(LOCAL_DIR, fileName), buffer);

    const base = (env.PUBLIC_API_URL || `http://localhost:${env.PORT}`).replace(/\/+$/, '');
    return {
      publicId: `local:${fileName}`,
      secureUrl: `${base}/uploads/${fileName}`,
      driver: 'local',
    };
  },

  async delete(publicId) {
    if (!publicId) return;
    if (publicId.startsWith('local:')) {
      await unlink(path.join(LOCAL_DIR, publicId.slice('local:'.length))).catch(() => {});
      return;
    }
    await cloudinaryUploader.deleteFromCloudinary(publicId).catch(() => {});
  },
};

export const localUploadDir = LOCAL_DIR;
export default storage;
