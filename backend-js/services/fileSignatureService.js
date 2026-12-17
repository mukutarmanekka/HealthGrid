const PDF_HEADER = Buffer.from('%PDF-', 'ascii');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function hasPdfHeader(buffer) {
  const headerLimit = Math.min(buffer.length, 1024);
  return buffer.subarray(0, headerLimit).indexOf(PDF_HEADER) !== -1;
}

function matchesFileSignature(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;

  switch (mimeType) {
    case 'application/pdf':
      return hasPdfHeader(buffer);
    case 'image/jpeg':
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return buffer.length >= PNG_SIGNATURE.length && buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE);
    default:
      return false;
  }
}

module.exports = { matchesFileSignature };
