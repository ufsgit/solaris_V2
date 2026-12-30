const express = require('express');
const controller = require('./document-sequences.controller');

const router = express.Router();

router.get('/', controller.getDocumentSequences);
router.get('/:id', controller.getDocumentSequenceById);
router.post('/', controller.createDocumentSequence);
router.put('/:id', controller.updateDocumentSequence);
router.delete('/:id', controller.deleteDocumentSequence);

module.exports = router;
