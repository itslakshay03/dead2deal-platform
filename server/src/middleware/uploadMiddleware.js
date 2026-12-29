import multer from 'multer';
import { validateBufferSignature } from '../utils/fileValidation.js';

// ── In-Memory Multer Storage (Files are never written to uncontrolled disk paths) ──
const storage = multer.memoryStorage();

// Whitelist specifications
const ALLOWED_PRODUCT_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_PRIVATE_DOC_MIMES = ['application/pdf', 'image/jpeg', 'image/png'];

/**
 * Filter factory checking reported file MIME and extensions during multipart parsing.
 * Real content bytes are verified subsequently in the validation middleware.
 */
function createMimeFilter(allowedMimes) {
  return (_req, file, cb) => {
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error(
        `Invalid file type "${file.mimetype}". Allowed types: ${allowedMimes.join(', ')}`
      );
      err.statusCode = 400;
      err.code = 'INVALID_FILE_TYPE';
      cb(err, false);
    }
  };
}

// ── Multer Instances ───────────────────────────────────────────────

/**
 * Multer parser for Product Images:
 * - JPEG, PNG, WebP
 * - Max 5 MB per file
 * - Max 5 files per request
 */
export const multerProductImages = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 5,
  },
  fileFilter: createMimeFilter(ALLOWED_PRODUCT_IMAGE_MIMES),
});

/**
 * Multer parser for Private Business Documents (KYC/GST/PAN):
 * - PDF, JPEG, PNG
 * - Max 10 MB per file
 * - Max 3 files per request
 */
export const multerPrivateDocuments = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 3,
  },
  fileFilter: createMimeFilter(ALLOWED_PRIVATE_DOC_MIMES),
});

// ── Signature Inspection Middlewares ────────────────────────────────

/**
 * Middleware running after Multer to verify true buffer magic bytes for product images.
 */
export function validateProductImagesSignature(req, _res, next) {
  const files = req.files ? (Array.isArray(req.files) ? req.files : Object.values(req.files).flat()) : (req.file ? [req.file] : []);

  if (!files || files.length === 0) {
    return next();
  }

  for (const file of files) {
    const result = validateBufferSignature(file.buffer, ALLOWED_PRODUCT_IMAGE_MIMES);
    if (!result.valid) {
      const err = new Error(
        `File verification failed for "${file.originalname}": ${result.error}`
      );
      err.statusCode = 400;
      err.code = 'FILE_SIGNATURE_MISMATCH';
      return next(err);
    }
    // Attach verified metadata to file object
    file.verifiedMime = result.detectedMime;
    file.verifiedExt = result.detectedExt;
  }

  next();
}

/**
 * Middleware running after Multer to verify true buffer magic bytes for private documents.
 */
export function validatePrivateDocumentsSignature(req, _res, next) {
  const files = req.files ? (Array.isArray(req.files) ? req.files : Object.values(req.files).flat()) : (req.file ? [req.file] : []);

  if (!files || files.length === 0) {
    return next();
  }

  for (const file of files) {
    const result = validateBufferSignature(file.buffer, ALLOWED_PRIVATE_DOC_MIMES);
    if (!result.valid) {
      const err = new Error(
        `File verification failed for "${file.originalname}": ${result.error}`
      );
      err.statusCode = 400;
      err.code = 'FILE_SIGNATURE_MISMATCH';
      return next(err);
    }
    // Attach verified metadata to file object
    file.verifiedMime = result.detectedMime;
    file.verifiedExt = result.detectedExt;
  }

  next();
}

/**
 * Express error handling wrapper for Multer upload errors.
 */
export function handleUploadErrors(err, _req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        code: 'LIMIT_FILE_SIZE',
        message: 'File size exceeds permitted threshold.',
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        code: 'LIMIT_FILE_COUNT',
        message: 'File count exceeds permitted limit per request.',
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        code: 'LIMIT_UNEXPECTED_FILE',
        message: `Unexpected upload field "${err.field}".`,
      });
    }
    return res.status(400).json({
      success: false,
      code: err.code,
      message: err.message,
    });
  }

  if (err && (err.code === 'INVALID_FILE_TYPE' || err.code === 'FILE_SIGNATURE_MISMATCH')) {
    return res.status(400).json({
      success: false,
      code: err.code,
      message: err.message,
    });
  }

  next(err);
}

