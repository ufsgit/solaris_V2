const express = require('express');
const documentsController = require('./documents.controller');

const router = express.Router();

router.get('/', documentsController.getDocumentTypes);
router.post('/', documentsController.createDocumentType);
router.put('/:id', documentsController.updateDocumentType);
router.delete('/:id', documentsController.deleteDocumentType);

module.exports = router;
