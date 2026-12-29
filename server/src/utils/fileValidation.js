/**
 * File Buffer Signature (Magic Bytes) Validator
 *
 * Inspects raw buffer headers to verify true file types regardless of
 * client-reported MIME types or file extensions.
 */

/**
 * Detect the actual format and MIME type of a file buffer based on magic byte signatures.
 * Returns { ext: string, mime: string } or null if unrecognized.
 *
 * @param {Buffer} buffer
 * @returns {{ ext: string, mime: string } | null}
 */
export function detectFileSignature(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 4) {
    return null;
  }

  // 1. JPEG / JPG: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xFF &&
    buffer[1] === 0xD8 &&
    buffer[2] === 0xFF
  ) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }

  // 2. PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 && // 'P'
    buffer[2] === 0x4E && // 'N'
    buffer[3] === 0x47 && // 'G'
    buffer[4] === 0x0D &&
    buffer[5] === 0x0A &&
    buffer[6] === 0x1A &&
    buffer[7] === 0x0A
  ) {
    return { ext: 'png', mime: 'image/png' };
  }

  // 3. WebP: Starts with 'RIFF' (0..3) and contains 'WEBP' at bytes (8..11)
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 && // 'R'
    buffer[1] === 0x49 && // 'I'
    buffer[2] === 0x46 && // 'F'
    buffer[3] === 0x46 && // 'F'
    buffer[8] === 0x57 && // 'W'
    buffer[9] === 0x45 && // 'E'
    buffer[10] === 0x42 && // 'B'
    buffer[11] === 0x50   // 'P'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }

  // 4. PDF: Starts with '%PDF-' (0x25 0x50 0x44 0x46 0x2D)
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 && // '%'
    buffer[1] === 0x50 && // 'P'
    buffer[2] === 0x44 && // 'D'
    buffer[3] === 0x46 && // 'F'
    buffer[4] === 0x2D   // '-'
  ) {
    return { ext: 'pdf', mime: 'application/pdf' };
  }

  return null;
}

/**
 * Validate that a buffer matches one of the allowed MIME types.
 *
 * @param {Buffer} buffer
 * @param {string[]} allowedMimes
 * @returns {{ valid: boolean, detectedMime: string | null, error?: string }}
 */
export function validateBufferSignature(buffer, allowedMimes) {
  const detected = detectFileSignature(buffer);

  if (!detected) {
    return {
      valid: false,
      detectedMime: null,
      error: 'Unrecognized file content or unsupported file format signature.',
    };
  }

  if (!allowedMimes.includes(detected.mime)) {
    return {
      valid: false,
      detectedMime: detected.mime,
      error: `Detected file type "${detected.mime}" is not allowed. Permitted types: ${allowedMimes.join(', ')}.`,
    };
  }

  return {
    valid: true,
    detectedMime: detected.mime,
    detectedExt: detected.ext,
  };
}

