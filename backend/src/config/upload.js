const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
const LEAD_DOCUMENT_UPLOAD_DIR = path.join(UPLOAD_DIR, 'lead_document');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}
if (!fs.existsSync(LEAD_DOCUMENT_UPLOAD_DIR)) {
  fs.mkdirSync(LEAD_DOCUMENT_UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME_PREFIXES = ['image/', 'video/', 'audio/'];
const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const randomName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, randomName);
  },
});

const fileFilter = (_req, file, cb) => {
  const mime = (file.mimetype || '').toLowerCase();
  const allowed =
    ALLOWED_MIME_PREFIXES.some((prefix) => mime.startsWith(prefix)) ||
    ALLOWED_DOC_MIMES.has(mime);

  if (!allowed) {
    const err = new Error(`Unsupported file type: ${file.mimetype}`);
    err.statusCode = 400;
    return cb(err);
  }
  return cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 16 * 1024 * 1024, // 16 MB
  },
});

const leadDocumentStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, LEAD_DOCUMENT_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeBase = path
      .basename(file.originalname || 'document', ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 60);
    const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${safeBase}${ext}`;
    cb(null, uniqueName);
  },
});

const leadDocumentUpload = multer({
  storage: leadDocumentStorage,
  fileFilter,
  limits: {
    fileSize: 16 * 1024 * 1024, // 16 MB
  },
});

function inferMessageTypeFromMime(mime = '') {
  const lower = mime.toLowerCase();
  if (lower.startsWith('image/')) return 'image';
  if (lower.startsWith('video/')) return 'video';
  if (lower.startsWith('audio/')) return 'audio';
  return 'document';
}

module.exports = {
  UPLOAD_DIR,
  LEAD_DOCUMENT_UPLOAD_DIR,
  upload,
  leadDocumentUpload,
  inferMessageTypeFromMime,
};
