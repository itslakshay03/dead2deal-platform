import { apiClient } from './apiClient.js';

/**
 * Uploads product images. Throws on any failure, including "storage not configured", so the
 * caller can refuse to save a listing that would point at images which do not exist.
 *
 * @param {File[]} files
 * @returns {Promise<{id: string, secureUrl: string}[]>}
 */
export async function uploadProductImages(files) {
  if (!files || files.length === 0) return [];

  // Entries may arrive wrapped ({ name, size, type, file }) or bare. Only real File objects can be
  // sent; a broken entry is dropped rather than failing every photo in the same batch.
  const local = files
    .map((entry) => (entry && entry.file instanceof File ? entry.file : entry))
    .filter((file) => file instanceof File);
  if (local.length === 0) {
    throw new Error('Those photos could not be read. Pick them again from your device.');
  }
  if (local.length > 5) {
    throw new Error(`You can upload up to 5 photos per listing (you selected ${local.length}).`);
  }

  const form = new FormData();
  local.forEach((file) => form.append('images', file, file.name));

  const res = await apiClient.postForm('/assets/products/upload', form);
  const assets = res?.uploadedAssets || [];

  if (assets.length !== local.length) {
    throw new Error('Some photos did not upload. Nothing was saved; please try again.');
  }

  return assets.map((asset) => ({ id: asset.id, secureUrl: asset.secureUrl }));
}

export default { uploadProductImages };
