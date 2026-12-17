const express = require('express');
const { leadDocumentUpload } = require('../../../config/upload');
const {
  listLeadDocuments,
  uploadLeadDocument,
  downloadLeadDocument,
  deleteLeadDocument,
} = require('./lead_document.controller');

const router = express.Router();

router.get('/:leadId', listLeadDocuments);
router.post('/:leadId', leadDocumentUpload.single('file'), uploadLeadDocument);
router.get('/:leadId/:documentId/download', downloadLeadDocument);
router.delete('/:leadId/:documentId', deleteLeadDocument);

module.exports = router;
