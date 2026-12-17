const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const VERSION = 'v1';
function getKey() {
  const encoded = process.env.ENCRYPTION_KEY;
  if (!encoded || !/^[a-fA-F0-9]{64}$/.test(encoded)) throw new Error('ENCRYPTION_KEY must be a 32-byte hexadecimal value');
  return Buffer.from(encoded, 'hex');
}
class EncryptionService {
  encrypt(data) {
    if (data === null || data === undefined) return data;
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(String(data), 'utf8'), cipher.final()]);
    return [VERSION, iv.toString('base64'), cipher.getAuthTag().toString('base64'), ciphertext.toString('base64')].join(':');
  }
  decrypt(payload) {
    if (payload === null || payload === undefined) return payload;
    const parts = String(payload).split(':');
    if (parts.length !== 4 || parts[0] !== VERSION) throw new Error('Unsupported or invalid encrypted payload');
    const [, ivEncoded, tagEncoded, ciphertextEncoded] = parts;
    const iv = Buffer.from(ivEncoded, 'base64');
    const tag = Buffer.from(tagEncoded, 'base64');
    if (iv.length !== 12 || tag.length !== 16) throw new Error('Invalid encrypted payload');
    const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(Buffer.from(ciphertextEncoded, 'base64')), decipher.final()]).toString('utf8');
  }
  hash(data) {
    if (data === null || data === undefined) return data;
    return crypto.createHash('sha256').update(String(data)).digest('hex');
  }
}
module.exports = new EncryptionService();