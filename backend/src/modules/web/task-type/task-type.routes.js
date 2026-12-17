const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const { requireAuth } = require('../../../middleware/auth.middleware');
const taskTypeController = require('./task-type.controller');

const router = express.Router();

const ICON_UPLOAD_DIR = path.join(__dirname, '..', '..', '..', '..', 'uploads', 'task-type-icon');

if (!fs.existsSync(ICON_UPLOAD_DIR)) {
  fs.mkdirSync(ICON_UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, ICON_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const randomName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, randomName);
  },
});

const uploadIcon = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    if (!mime.startsWith('image/')) {
      const err = new Error('Only image files are allowed for task type icon.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post('/upload-icon', requireAuth, uploadIcon.single('icon'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No icon file uploaded.' });
  }
  return res.json({
    success: true,
    data: {
      filename: req.file.filename,
      path: `/uploads/task-type-icon/${req.file.filename}`,
    },
  });
});

router.get('/', requireAuth, taskTypeController.list);
router.get('/:id', requireAuth, taskTypeController.getById);
router.post('/', requireAuth, taskTypeController.create);
router.put('/:id', requireAuth, taskTypeController.update);
router.delete('/:id', requireAuth, taskTypeController.remove);

module.exports = router;
