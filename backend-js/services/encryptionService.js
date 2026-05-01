const crypto = require('crypto');

class EncryptionService {
  constructor() {
    this.keyStr = process.env.ENCRYPTION_KEY || 'hackathon32bytekey1234567890abc';
    if (this.keyStr.length !== 32) {
      this.keyStr = this.keyStr.padEnd(32, '0').slice(0, 32);
    }
  }

  encrypt(data) {
    if (!data) return data;
    // Mock encryption using base64 for hackathon
    return Buffer.from(data, 'utf-8').toString('base64');
  }

  decrypt(data) {
    if (!data) return data;
    try {
      return Buffer.from(data, 'base64').toString('utf-8');
    } catch {
      return data;
    }
  }

  hash(data) {
    if (!data) return data;
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  hashPassword(password) {
    if (!password) return null;
    return crypto.createHash('sha512').update(password + this.keyStr).digest('hex');
  }

  comparePassword(plain, hashed) {
    return this.hashPassword(plain) === hashed;
  }
}

module.exports = new EncryptionService();
