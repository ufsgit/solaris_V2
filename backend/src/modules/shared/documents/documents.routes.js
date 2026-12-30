const express = require('express');
const authMiddleware = require('../../../middleware/auth.middleware');
const documentsController = require('./documents.controller');

const router = express.Router();

router.use(authMiddleware);
router.get('/', documentsController.getDocumentTypes);
router.post('/', documentsController.createDocumentType);
router.put('/:id', documentsController.updateDocumentType);
router.delete('/:id', documentsController.deleteDocumentType);

module.exports = router;

