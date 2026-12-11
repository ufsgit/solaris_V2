const express = require('express');
const multer = require('multer');
const { importLeads } = require('./lead-import.controller');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post('/', upload.single('file'), importLeads);

module.exports = router;
