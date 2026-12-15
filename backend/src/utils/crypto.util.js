const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const ENC_PREFIX = 'enc:v1:';

function getEncryptionKey() {
  const secret = process.env.TOKEN_ENCRYPTION_KEY || process.env.JWT_SECRET || 'solaris-v2-dev-key';
  return crypto.createHash('sha256').update(secret).digest();
}

/**
 * Encrypts a plaintext token for storage in social_accounts.token.
 */
function encryptToken(plainText) {
  if (!plainText || typeof plainText !== 'string') return plainText;
  if (plainText.startsWith(ENC_PREFIX)) return plainText;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${ENC_PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts a stored token; gracefully returns plaintext if token was stored unencrypted.
 */
function decryptToken(storedValue) {
  if (!storedValue || typeof storedValue !== 'string') return storedValue;
  if (!storedValue.startsWith(ENC_PREFIX)) return storedValue;

  const parts = storedValue.slice(ENC_PREFIX.length).split(':');
  if (parts.length !== 3) return storedValue;

  try {
    const [ivHex, authTagHex, dataHex] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch (err) {
    console.error('Failed to decrypt social account token:', err.message);
    return storedValue;
  }
}

/**
 * Generates a cryptographically random URL-safe widget token.
 */
function generateWidgetToken() {
  return `wgt_${crypto.randomBytes(20).toString('hex')}`;
}

/**
 * Verifies Meta's X-Hub-Signature-256 header against the raw request buffer.
 * Returns true if META_APP_SECRET is not configured (dev convenience) or signature matches.
 */
function verifyMetaSignature(rawBody, signatureHeader) {
  const secrets = [process.env.META_APP_SECRET, process.env.WLINK_APP_SECRET]
    .map((s) => (typeof s === 'string' ? s.trim() : ''))
    .filter(Boolean);

  if (secrets.length === 0) {
    return true;
  }
  if (!rawBody || !signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }

  const providedSig = signatureHeader.slice('sha256='.length);
  const providedBuf = Buffer.from(providedSig, 'hex');

  return secrets.some((appSecret) => {
    const expectedSig = crypto
      .createHmac('sha256', appSecret)
      .update(rawBody)
      .digest('hex');
    const expectedBuf = Buffer.from(expectedSig, 'hex');
    return (
      providedBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(providedBuf, expectedBuf)
    );
  });
}

module.exports = {
  encryptToken,
  decryptToken,
  generateWidgetToken,
  verifyMetaSignature,
};
