import { db } from '../config/db.js';
import { storage } from '../utils/storage.js';
import { assetRepository } from '../repositories/assetRepository.js';

/**
 * Removing the picture when the thing that owned it goes away.
 *
 * Uploading a file wrote both a Cloudinary object and an Asset row. Deleting the listing or the
 * account used to remove only the row (or leave it behind entirely: the inventory relation is
 * SetNull and the uploader relation cascades), so the stored file stayed in the cloud forever.
 *
 * A file is destroyed only when nothing else names it. The same URL can sit in another listing's
 * images array, and the rows are not the only record of a picture: a listing keeps its images as
 * URLs, so the check runs over the records themselves and not just over the Asset table.
 */

const LOG_PREFIX = '[assets]';

/** Every record that can still name this file. */
async function isStillReferenced(asset, excludeIds) {
  const otherRows = await db.asset.count({
    where: { secureUrl: asset.secureUrl, id: { notIn: excludeIds } },
  });
  if (otherRows > 0) return true;

  // Product pictures live on the listing as URLs. The column is JSON, so the URL is looked for in
  // its text: a listing that still shows this picture keeps it alive whatever the Asset rows say.
  const listingRows = await db.$queryRaw`
    SELECT 1 AS referenced
    FROM "InventoryItem"
    WHERE images IS NOT NULL AND images::text LIKE ${`%${asset.secureUrl}%`}
    LIMIT 1
  `;
  return Array.isArray(listingRows) && listingRows.length > 0;
}

/**
 * Destroy the stored files for these assets and remove their rows.
 *
 * Call this after the owning record is gone, so the record being deleted does not count as a
 * reference to its own picture. A storage failure is logged and does not stop the delete the
 * person asked for; the row still goes, so the file is only reported, never silently kept.
 */
export async function releaseAssets(assets, { logger = console } = {}) {
  const list = (assets || []).filter(Boolean);
  if (list.length === 0) return { destroyed: 0, kept: 0, failed: 0 };

  const ids = list.map((a) => a.id);
  const result = { destroyed: 0, kept: 0, failed: 0 };

  for (const asset of list) {
    try {
      if (await isStillReferenced(asset, ids)) {
        result.kept += 1;
        logger.info(`${LOG_PREFIX} kept ${asset.publicId}: another record still shows this picture`);
      } else {
        await storage.delete(asset.publicId);
        result.destroyed += 1;
      }
    } catch (err) {
      result.failed += 1;
      logger.warn(`${LOG_PREFIX} could not remove ${asset.publicId}: ${err.message}`);
    }
    // The row belongs to the record that was deleted either way; a kept file is still named by the
    // record that kept it, so nothing is lost by dropping the metadata row.
    await assetRepository.deleteById(asset.id).catch(() => null);
  }

  return result;
}

/** The assets of one listing. Read before the listing is deleted, released after. */
export async function assetsOfInventoryItem(inventoryItemId) {
  return assetRepository.findByInventoryItem(inventoryItemId);
}

/** Every asset an account uploaded. Read before the account is deleted, released after. */
export async function assetsOfUploader(userId) {
  return assetRepository.findByUploader(userId);
}

export default { releaseAssets, assetsOfInventoryItem, assetsOfUploader };
