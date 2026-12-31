/**
 * A very small PDF writer: one page of text, Helvetica, no dependency.
 *
 * An invoice is a document a buyer keeps, so it has to be a real PDF rather than an HTML page.
 * Pulling in a PDF library for one page of text would add a dependency to audit and keep; this
 * writes the smallest correct file that opens everywhere.
 */
const escapeText = (text) =>
  String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    // Anything outside Latin-1 would break the byte offsets; replace it rather than corrupt the file.
    .replace(/[^\x20-\x7E]/g, (ch) => (ch === '₹' ? 'Rs.' : '?'));

/**
 * lines: [{ text, size?, bold?, gap? }] drawn top to bottom.
 * Returns a Buffer holding a complete single-page PDF.
 */
const PAGE_WIDTH = 595;
const MARGIN = 56;

/**
 * Break a line into pieces that fit the page. A payout line with its breakdown ran off the right
 * edge and the number was cut in half; nothing here wraps text, so it has to be done by hand.
 */
function wrapText(text, size) {
  const maxChars = Math.max(20, Math.floor((PAGE_WIDTH - 2 * MARGIN) / (size * 0.5)));
  const words = String(text ?? '').split(/\s+/);
  const out = [];
  let current = '';
  for (const word of words) {
    if (!current) { current = word; continue; }
    if ((current + ' ' + word).length <= maxChars) current += ' ' + word;
    else { out.push(current); current = word; }
  }
  if (current) out.push(current);
  return out.length ? out : [''];
}

export function simplePdf(lines) {
  const pageHeight = 842;
  const left = MARGIN;
  let y = pageHeight - 64;
  const parts = [];

  for (const line of lines) {
    const size = line.size || 11;
    const font = line.bold ? '/F2' : '/F1';
    const pieces = wrapText(line.text, size);
    y -= line.gap ?? size + 6;
    pieces.forEach((piece, index) => {
      if (index > 0) y -= size + 3;
      parts.push(`BT ${font} ${size} Tf ${left} ${y} Td (${escapeText(piece)}) Tj ET`);
    });
  }

  const content = parts.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 ${pageHeight}] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'latin1');
}

export default simplePdf;
