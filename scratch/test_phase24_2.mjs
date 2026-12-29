/**
 * Phase 24.2 Verification & Security Test Suite
 *
 * Validates:
 * 1. Valid JPEG, PNG, WebP, PDF magic bytes signatures
 * 2. Invalid signatures rejection
 * 3. MIME spoofing detection (e.g. .jpg file containing text or exe)
 * 4. Multer file size threshold rejection
 * 5. Multer file count limit rejection
 * 6. Missing Cloudinary credentials safe detection & safe failure assertion
 * 7. Server startup without Cloudinary configured in development
 */

import { detectFileSignature, validateBufferSignature } from '../server/src/utils/fileValidation.js';
import { isCloudinaryConfigured, assertCloudinaryConfigured } from '../server/src/config/cloudinary.js';
import express from 'express';
import http from 'http';
import {
  multerProductImages,
  validateProductImagesSignature,
  multerPrivateDocuments,
  validatePrivateDocumentsSignature,
  handleUploadErrors,
} from '../server/src/middleware/uploadMiddleware.js';

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    passedTests++;
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
  }
}

// ── Synthetic Buffer Generators ──────────────────────────────────────
const VALID_JPEG = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46]);
const VALID_PNG = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00]);
const VALID_WEBP = Buffer.from([
  0x52, 0x49, 0x46, 0x46, // 'RIFF'
  0x20, 0x00, 0x00, 0x00, // size
  0x57, 0x45, 0x42, 0x50, // 'WEBP'
  0x56, 0x50, 0x38, 0x20  // 'VP8 '
]);
const VALID_PDF = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]); // '%PDF-1.4'
const SPOOFED_JPEG = Buffer.from('<!DOCTYPE html><html><body>malicious payload</body></html>');
const SPOOFED_PDF = Buffer.from('MZ\x90\x00\x03\x00\x00\x00 (Fake Windows Executable)');

async function runTests() {
  console.log('🧪 Starting Phase 24.2 Security & Configuration Test Suite...\n');

  // 1. Signature Tests
  console.log('--- 1. Buffer Signature Recognition ---');
  const jpegDet = detectFileSignature(VALID_JPEG);
  assert(jpegDet && jpegDet.mime === 'image/jpeg' && jpegDet.ext === 'jpg', 'Valid JPEG signature detected');

  const pngDet = detectFileSignature(VALID_PNG);
  assert(pngDet && pngDet.mime === 'image/png' && pngDet.ext === 'png', 'Valid PNG signature detected');

  const webpDet = detectFileSignature(VALID_WEBP);
  assert(webpDet && webpDet.mime === 'image/webp' && webpDet.ext === 'webp', 'Valid WebP signature detected');

  const pdfDet = detectFileSignature(VALID_PDF);
  assert(pdfDet && pdfDet.mime === 'application/pdf' && pdfDet.ext === 'pdf', 'Valid PDF signature detected');

  // 2. Spoofing & Rejection Tests
  console.log('\n--- 2. MIME Spoofing & Invalid Content Rejection ---');
  const spoofedJpgVal = validateBufferSignature(SPOOFED_JPEG, ['image/jpeg', 'image/png', 'image/webp']);
  assert(!spoofedJpgVal.valid, 'HTML content claiming to be JPEG is strictly rejected');

  const spoofedPdfVal = validateBufferSignature(SPOOFED_PDF, ['application/pdf']);
  assert(!spoofedPdfVal.valid, 'Binary EXE content claiming to be PDF is strictly rejected');

  const pdfAsProductImage = validateBufferSignature(VALID_PDF, ['image/jpeg', 'image/png', 'image/webp']);
  assert(!pdfAsProductImage.valid, 'PDF file attempted in product image slot is rejected');

  // 3. Cloudinary Configuration Tests
  console.log('\n--- 3. Cloudinary Safe Detection & Error Assertion ---');
  const configured = isCloudinaryConfigured();
  console.log(`  ℹ️ Cloudinary Configured Status: ${configured}`);

  let caughtError = null;
  if (!configured) {
    try {
      assertCloudinaryConfigured();
    } catch (err) {
      caughtError = err;
    }
    assert(
      caughtError && caughtError.statusCode === 503 && caughtError.code === 'STORAGE_NOT_CONFIGURED',
      'assertCloudinaryConfigured throws HTTP 503 STORAGE_NOT_CONFIGURED when credentials missing'
    );
  } else {
    try {
      assertCloudinaryConfigured();
      assert(true, 'assertCloudinaryConfigured passes when credentials provided');
    } catch {
      assert(false, 'Unexpected failure on configured credentials');
    }
  }

  // 4. Express Upload Pipeline Integration Tests
  console.log('\n--- 4. Multer Memory Upload Middleware & HTTP Error Handling ---');
  const app = express();

  app.post(
    '/test/upload/images',
    multerProductImages.array('images', 5),
    validateProductImagesSignature,
    (req, res) => {
      res.status(200).json({ success: true, count: req.files.length });
    }
  );

  app.post(
    '/test/upload/docs',
    multerPrivateDocuments.array('documents', 3),
    validatePrivateDocumentsSignature,
    (req, res) => {
      res.status(200).json({ success: true, count: req.files.length });
    }
  );

  app.use(handleUploadErrors);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 4.1 Valid Image Upload
    const boundary = '----Dead2DealTestBoundary' + Math.random().toString(16).slice(2);
    const bodyValidJpg = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="images"; filename="gear.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
      VALID_JPEG,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const resValid = await fetch(`${baseUrl}/test/upload/images`, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
      body: bodyValidJpg,
    });
    const jsonValid = await resValid.json();
    assert(resValid.status === 200 && jsonValid.count === 1, 'Valid JPEG multipart upload succeeds through pipeline');

    // 4.2 Spoofed File Upload via HTTP (MIME header says image/jpeg, but body is HTML)
    const bodySpoofed = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="images"; filename="payload.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
      SPOOFED_JPEG,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const resSpoofed = await fetch(`${baseUrl}/test/upload/images`, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
      body: bodySpoofed,
    });
    const jsonSpoofed = await resSpoofed.json();
    assert(resSpoofed.status === 400 && jsonSpoofed.code === 'FILE_SIGNATURE_MISMATCH', 'Spoofed file is rejected with HTTP 400 FILE_SIGNATURE_MISMATCH');

    // 4.3 Oversized File Rejection (> 5MB for product images)
    const oversizedBuffer = Buffer.alloc(5.5 * 1024 * 1024); // 5.5 MB
    const bodyOversized = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="images"; filename="huge.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
      oversizedBuffer,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const resOversized = await fetch(`${baseUrl}/test/upload/images`, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
      body: bodyOversized,
    });
    const jsonOversized = await resOversized.json();
    assert(resOversized.status === 400 && jsonOversized.code === 'LIMIT_FILE_SIZE', 'Oversized file (>5MB) rejected with HTTP 400 LIMIT_FILE_SIZE');

    // 4.4 Exceeded File Count Rejection (> 3 for docs)
    let bodyCountParts = [];
    for (let i = 0; i < 4; i++) {
      bodyCountParts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="documents"; filename="doc${i}.pdf"\r\nContent-Type: application/pdf\r\n\r\n`));
      bodyCountParts.push(VALID_PDF);
      bodyCountParts.push(Buffer.from('\r\n'));
    }
    bodyCountParts.push(Buffer.from(`--${boundary}--\r\n`));
    const bodyCount = Buffer.concat(bodyCountParts);

    const resCount = await fetch(`${baseUrl}/test/upload/docs`, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
      body: bodyCount,
    });
    const jsonCount = await resCount.json();
    assert(resCount.status === 400 && jsonCount.code === 'LIMIT_FILE_COUNT', 'Exceeded file count (>3 docs) rejected with HTTP 400 LIMIT_FILE_COUNT');

  } finally {
    server.close();
  }

  console.log(`\n========================================`);
  console.log(`Summary: ${passedTests} / ${totalTests} tests passed.`);
  console.log(`========================================\n`);

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test runner failure:', err);
  process.exit(1);
});

