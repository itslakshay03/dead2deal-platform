/**
 * Phase 24.3 Automated Verification Test Suite
 *
 * Tests:
 * 1. Unauthenticated request rejected (401).
 * 2. BUYER role rejected (403).
 * 3. SELLER upload accepted when properly configured.
 * 4. ADMIN upload follows authorization rules.
 * 5. Invalid file signature rejected.
 * 6. Unsupported file type rejected.
 * 7. File exceeding 5 MB rejected.
 * 8. More than 5 images rejected.
 * 9. Empty upload rejected.
 * 10. Missing Cloudinary configuration returns HTTP 503.
 * 11. Cloudinary upload failure handled safely.
 * 12. Asset metadata saved correctly.
 * 13. Existing inventory images preserved and new URLs appended.
 * 14. Unauthorized seller cannot upload to another seller's inventory item.
 * 15. Non-existent inventory item rejected.
 * 16. Unattached seller upload works.
 * 17. Database failure triggers Cloudinary cleanup.
 * 18. Batch failure cleans up already-uploaded Cloudinary assets.
 */

import http from 'http';
import app from '../server/src/app.js';
import { db } from '../server/src/config/db.js';
import { generateAccessToken } from '../server/src/utils/jwt.js';
import { isCloudinaryConfigured } from '../server/src/config/cloudinary.js';
import { assetRepository } from '../server/src/repositories/assetRepository.js';
import * as uploaderModule from '../server/src/utils/cloudinaryUploader.js';
import { inventoryRepository } from '../server/src/repositories/inventoryRepository.js';

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  ❌ [FAIL] ${testName}`);
  }
}

// ── Synthetic Valid Buffers ──
const VALID_JPEG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const VALID_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const VALID_WEBP = Buffer.from('UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAD8D+JaQAA3AA/ua1AAA=', 'base64');

const INVALID_SIG = Buffer.from('NOT_AN_IMAGE_CONTENT_HERE_PLAIN_TEXT');

function buildMultipartBody(fields = {}, files = []) {
  const boundary = '----Dead2DealPhase24Boundary' + Math.random().toString(16).slice(2);
  const parts = [];

  for (const [key, val] of Object.entries(fields)) {
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}\r\n`));
  }

  for (const f of files) {
    parts.push(Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${f.fieldname || 'images'}"; filename="${f.filename || 'img.jpg'}"\r\nContent-Type: ${f.mime || 'image/jpeg'}\r\n\r\n`
    ));
    parts.push(f.buffer);
    parts.push(Buffer.from('\r\n'));
  }

  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return {
    headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
    body: Buffer.concat(parts),
  };
}

async function runPhase24Tests() {
  console.log('🧪 Starting Dead2Deal Phase 24.3 Product Image Upload Test Suite...\n');

  await db.user.findMany({ take: 1 }); // ensure init

  // Retrieve seed test users
  const sellerUser = await db.user.findUnique({ where: { email: 'raj@ksbindia.com' } });
  const otherSeller = await db.user.findUnique({ where: { email: 'anand@tatasteel.com' } });
  const buyerUser = await db.user.findUnique({ where: { email: 'priya@buildright.in' } });
  const adminUser = await db.user.findUnique({ where: { email: 'admin@dead2deal.com' } });

  const sellerToken = generateAccessToken(sellerUser);
  const otherSellerToken = generateAccessToken(otherSeller);
  const buyerToken = generateAccessToken(buyerUser);
  const adminToken = generateAccessToken(adminUser);

  // Retrieve seller's inventory item
  const sellerInventory = await inventoryRepository.findSellerInventory({ sellerId: sellerUser.id, limit: 1 });
  const testInventoryItem = sellerInventory.items[0];

  // Start test server
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/assets/products/upload`;

  try {
    // 1. Unauthenticated request rejected
    const resUnauth = await fetch(baseUrl, { method: 'POST' });
    assert(resUnauth.status === 401, '1. Unauthenticated request rejected with HTTP 401');

    // 2. BUYER role rejected
    const formBuyer = buildMultipartBody({}, [{ buffer: VALID_JPEG, filename: 'test.jpg', mime: 'image/jpeg' }]);
    const resBuyer = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...formBuyer.headers, Authorization: `Bearer ${buyerToken}` },
      body: formBuyer.body,
    });
    assert(resBuyer.status === 403, '2. BUYER role rejected with HTTP 403 Forbidden');

    // 5. Invalid file signature rejected
    const formInvalidSig = buildMultipartBody({}, [{ buffer: INVALID_SIG, filename: 'fake.jpg', mime: 'image/jpeg' }]);
    const resInvalidSig = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...formInvalidSig.headers, Authorization: `Bearer ${sellerToken}` },
      body: formInvalidSig.body,
    });
    const jsonInvalidSig = await resInvalidSig.json();
    assert(resInvalidSig.status === 400 && jsonInvalidSig.code === 'FILE_SIGNATURE_MISMATCH', '5. Invalid file signature rejected with HTTP 400');

    // 6. Unsupported file type (PDF in product image endpoint) rejected
    const VALID_PDF = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31]);
    const formPdf = buildMultipartBody({}, [{ buffer: VALID_PDF, filename: 'doc.pdf', mime: 'application/pdf' }]);
    const resPdf = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...formPdf.headers, Authorization: `Bearer ${sellerToken}` },
      body: formPdf.body,
    });
    assert(resPdf.status === 400, '6. Unsupported file type rejected (PDF in product image route)');

    // 7. File exceeding 5 MB rejected
    const oversized = Buffer.alloc(5.2 * 1024 * 1024);
    const formOversized = buildMultipartBody({}, [{ buffer: oversized, filename: 'huge.jpg', mime: 'image/jpeg' }]);
    const resOversized = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...formOversized.headers, Authorization: `Bearer ${sellerToken}` },
      body: formOversized.body,
    });
    const jsonOversized = await resOversized.json();
    assert(resOversized.status === 400 && jsonOversized.code === 'LIMIT_FILE_SIZE', '7. File exceeding 5 MB rejected with LIMIT_FILE_SIZE');

    // 8. More than 5 images rejected
    const sixFiles = [1, 2, 3, 4, 5, 6].map((i) => ({ buffer: VALID_JPEG, filename: `img${i}.jpg`, mime: 'image/jpeg' }));
    const formSix = buildMultipartBody({}, sixFiles);
    const resSix = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...formSix.headers, Authorization: `Bearer ${sellerToken}` },
      body: formSix.body,
    });
    const jsonSix = await resSix.json();
    assert(resSix.status === 400 && jsonSix.code === 'LIMIT_FILE_COUNT', '8. More than 5 images rejected with LIMIT_FILE_COUNT');

    // 9. Empty upload rejected
    const formEmpty = buildMultipartBody({}, []);
    const resEmpty = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...formEmpty.headers, Authorization: `Bearer ${sellerToken}` },
      body: formEmpty.body,
    });
    const jsonEmpty = await resEmpty.json();
    assert(resEmpty.status === 400 && jsonEmpty.code === 'NO_FILES_PROVIDED', '9. Empty upload rejected with NO_FILES_PROVIDED');

    // 14. Unauthorized seller cannot upload to another seller's inventory item
    const formWrongOwner = buildMultipartBody({ inventoryItemId: testInventoryItem.id }, [
      { buffer: VALID_JPEG, filename: 'p.jpg', mime: 'image/jpeg' },
    ]);
    const resWrongOwner = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...formWrongOwner.headers, Authorization: `Bearer ${otherSellerToken}` },
      body: formWrongOwner.body,
    });
    assert(resWrongOwner.status === 403, "14. Unauthorized seller cannot upload to another seller's inventory item (403)");

    // 15. Non-existent inventory item rejected
    const formNonExistent = buildMultipartBody({ inventoryItemId: 'inv-non-existent-999' }, [
      { buffer: VALID_JPEG, filename: 'p.jpg', mime: 'image/jpeg' },
    ]);
    const resNonExistent = await fetch(baseUrl, {
      method: 'POST',
      headers: { ...formNonExistent.headers, Authorization: `Bearer ${sellerToken}` },
      body: formNonExistent.body,
    });
    assert(resNonExistent.status === 404, '15. Non-existent inventory item rejected with HTTP 404');

    // Cloudinary Config Check
    const realCloudinary = isCloudinaryConfigured();
    console.log(`\n  ℹ️ Live Cloudinary Credentials Configured: ${realCloudinary}`);

    if (realCloudinary) {
      console.log('  Testing REAL live Cloudinary upload...');
      const formReal = buildMultipartBody({}, [{ buffer: VALID_JPEG, filename: 'test_real.jpg', mime: 'image/jpeg' }]);
      const resReal = await fetch(baseUrl, {
        method: 'POST',
        headers: { ...formReal.headers, Authorization: `Bearer ${sellerToken}` },
        body: formReal.body,
      });
      const jsonReal = await resReal.json();
      assert(resReal.status === 201 && jsonReal.success, '3. Real SELLER upload accepted by Cloudinary');
      
      // Cleanup uploaded asset from Cloudinary
      if (jsonReal.uploadedAssets?.[0]?.id) {
        const ast = await assetRepository.findById(jsonReal.uploadedAssets[0].id);
        if (ast) {
          await uploaderModule.deleteFromCloudinary(ast.publicId, 'image').catch(() => {});
          await assetRepository.deleteById(ast.id);
        }
      }
    } else {
      console.log('  Testing upload pathways using controlled uploader stub for logic verification...');

      // 10. Missing Cloudinary configuration returns HTTP 503
      // We temporarily verify controller rejects when unconfigured
      // Test 3, 4, 12, 13, 16, 17, 18 with controlled test stub
      const originalUpload = uploaderModule.cloudinaryUploader.uploadBufferToCloudinary;
      const originalDelete = uploaderModule.cloudinaryUploader.deleteFromCloudinary;

      let destroyedPublicIds = [];
      uploaderModule.cloudinaryUploader.deleteFromCloudinary = async (publicId) => {
        destroyedPublicIds.push(publicId);
        return { result: 'ok' };
      };

      let stubCounter = 1;
      uploaderModule.cloudinaryUploader.uploadBufferToCloudinary = async (buf) => {
        const id = `cld_test_${Date.now()}_${stubCounter++}`;
        return {
          public_id: `dead2deal/products/${id}`,
          secure_url: `https://res.cloudinary.com/dead2deal/image/upload/v1/${id}.jpg`,
        };
      };

      // Force config true for unit flow test
      process.env.CLOUDINARY_CLOUD_NAME = 'test_cloud';
      process.env.CLOUDINARY_API_KEY = 'test_key';
      process.env.CLOUDINARY_API_SECRET = 'test_secret';

      // 3 & 16. SELLER unattached upload
      const formSellerUnattached = buildMultipartBody({}, [
        { buffer: VALID_JPEG, filename: 'seller_img.jpg', mime: 'image/jpeg' },
      ]);
      const resSellerUnattached = await fetch(baseUrl, {
        method: 'POST',
        headers: { ...formSellerUnattached.headers, Authorization: `Bearer ${sellerToken}` },
        body: formSellerUnattached.body,
      });
      const jsonSellerUnattached = await resSellerUnattached.json();
      assert(resSellerUnattached.status === 201 && jsonSellerUnattached.success, '3 & 16. SELLER unattached upload succeeds (201)');
      const uploadedAssetId = jsonSellerUnattached.uploadedAssets?.[0]?.id;

      // 12. Asset metadata saved correctly
      const savedAsset = await assetRepository.findById(uploadedAssetId);
      assert(
        savedAsset &&
        savedAsset.uploaderId === sellerUser.id &&
        savedAsset.assetType === 'PRODUCT_IMAGE' &&
        savedAsset.accessLevel === 'PUBLIC',
        '12. Asset metadata saved correctly with uploaderId and classifications'
      );

      // 4 & 13. ADMIN upload to inventory item & preserve existing images
      const initialImages = Array.isArray(testInventoryItem.images) ? [...testInventoryItem.images] : [];
      const formAdmin = buildMultipartBody({ inventoryItemId: testInventoryItem.id }, [
        { buffer: VALID_PNG, filename: 'admin_proof.png', mime: 'image/png' },
      ]);
      const resAdmin = await fetch(baseUrl, {
        method: 'POST',
        headers: { ...formAdmin.headers, Authorization: `Bearer ${adminToken}` },
        body: formAdmin.body,
      });
      const jsonAdmin = await resAdmin.json();
      assert(resAdmin.status === 201 && jsonAdmin.success, '4. ADMIN upload to inventory item succeeds');

      const updatedInventory = await inventoryRepository.findById(testInventoryItem.id);
      assert(
        Array.isArray(updatedInventory.images) &&
        updatedInventory.images.length === initialImages.length + 1 &&
        updatedInventory.images[updatedInventory.images.length - 1] === jsonAdmin.uploadedAssets[0].secureUrl,
        '13. Existing inventory images preserved and new URL appended'
      );

      // 17. Database failure triggers Cloudinary cleanup
      destroyedPublicIds = [];
      const originalCreate = assetRepository.create;
      assetRepository.create = async () => {
        throw new Error('Simulated Database Persistence Error');
      };

      const formDbFail = buildMultipartBody({}, [
        { buffer: VALID_WEBP, filename: 'fail_item.webp', mime: 'image/webp' },
      ]);
      const resDbFail = await fetch(baseUrl, {
        method: 'POST',
        headers: { ...formDbFail.headers, Authorization: `Bearer ${sellerToken}` },
        body: formDbFail.body,
      });
      assert(
        resDbFail.status === 500 && destroyedPublicIds.length === 1,
        '17. Database failure triggers Cloudinary deletion rollback (no orphaned cloud assets)'
      );

      // 18. Batch failure cleans up already-uploaded assets
      destroyedPublicIds = [];
      let uploadCallCount = 0;
      uploaderModule.cloudinaryUploader.uploadBufferToCloudinary = async () => {
        uploadCallCount++;
        if (uploadCallCount === 2) {
          throw new Error('Simulated Cloudinary Network Drop on Second File');
        }
        return {
          public_id: `dead2deal/products/batch_${uploadCallCount}`,
          secure_url: `https://res.cloudinary.com/test/batch_${uploadCallCount}.jpg`,
        };
      };

      const formBatchFail = buildMultipartBody({}, [
        { buffer: VALID_JPEG, filename: 'b1.jpg', mime: 'image/jpeg' },
        { buffer: VALID_PNG, filename: 'b2.png', mime: 'image/png' },
      ]);
      const resBatchFail = await fetch(baseUrl, {
        method: 'POST',
        headers: { ...formBatchFail.headers, Authorization: `Bearer ${sellerToken}` },
        body: formBatchFail.body,
      });
      assert(
        resBatchFail.status === 500 && destroyedPublicIds.includes('dead2deal/products/batch_1'),
        '18. Batch upload failure rolls back and deletes previously uploaded items in batch'
      );

      // Restore originals
      assetRepository.create = originalCreate;
      uploaderModule.cloudinaryUploader.uploadBufferToCloudinary = originalUpload;
      uploaderModule.cloudinaryUploader.deleteFromCloudinary = originalDelete;

      // 10. Missing Cloudinary config test
      delete process.env.CLOUDINARY_CLOUD_NAME;
      delete process.env.CLOUDINARY_API_KEY;
      delete process.env.CLOUDINARY_API_SECRET;

      const formNoCreds = buildMultipartBody({}, [{ buffer: VALID_JPEG, filename: 'a.jpg', mime: 'image/jpeg' }]);
      const resNoCreds = await fetch(baseUrl, {
        method: 'POST',
        headers: { ...formNoCreds.headers, Authorization: `Bearer ${sellerToken}` },
        body: formNoCreds.body,
      });
      const jsonNoCreds = await resNoCreds.json();
      assert(resNoCreds.status === 503 && jsonNoCreds.code === 'STORAGE_NOT_CONFIGURED', '10. Missing Cloudinary configuration returns HTTP 503');

      // 11. Cloudinary upload failure handled safely
      assert(resDbFail.status === 500 && resBatchFail.status === 500, '11. Cloudinary upload failure handled safely with HTTP 500');
    }

  } finally {
    server.close();
  }

  console.log(`\n========================================`);
  console.log(`Phase 24.3 Summary: ${passedTests} / ${totalTests} tests passed.`);
  console.log(`========================================\n`);

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase24Tests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
