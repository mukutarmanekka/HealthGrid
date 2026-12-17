const test = require('node:test');
const assert = require('node:assert/strict');
const { matchesFileSignature } = require('../services/fileSignatureService');

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('recognizes allowed PDF, JPEG, and PNG file signatures', () => {
  assert.equal(matchesFileSignature(Buffer.from('%PDF-1.7\n'), 'application/pdf'), true);
  assert.equal(matchesFileSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg'), true);
  assert.equal(matchesFileSignature(pngSignature, 'image/png'), true);
});

test('accepts a PDF header within the first 1024 bytes only', () => {
  const valid = Buffer.concat([Buffer.from('%'.repeat(100)), Buffer.from('%PDF-1.7')]);
  const invalid = Buffer.concat([Buffer.from('%'.repeat(1024)), Buffer.from('%PDF-1.7')]);
  assert.equal(matchesFileSignature(valid, 'application/pdf'), true);
  assert.equal(matchesFileSignature(invalid, 'application/pdf'), false);
});

test('rejects empty, malformed, mismatched, and unsupported content', () => {
  assert.equal(matchesFileSignature(Buffer.alloc(0), 'image/png'), false);
  assert.equal(matchesFileSignature(Buffer.from('not a png'), 'image/png'), false);
  assert.equal(matchesFileSignature(Buffer.from('%PDF-1.7'), 'image/jpeg'), false);
  assert.equal(matchesFileSignature(pngSignature, 'application/pdf'), false);
  assert.equal(matchesFileSignature(pngSignature, 'image/svg+xml'), false);
  assert.equal(matchesFileSignature(null, 'image/png'), false);
});
