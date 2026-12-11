const express = require('express');
const multer = require('multer');
const {
  listLeadOptions,
  listCustomFieldsByEnquiries,
  getLead,
  addLead,
  editLead,
  removeLead,
  importLeads,
} = require('./leads.controller');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.get('/options', listLeadOptions);
router.get('/custom-fields', listCustomFieldsByEnquiries);
router.post('/import', upload.single('file'), importLeads);
router.get('/:id', getLead);
router.post('/', addLead);
router.put('/:id', editLead);
router.delete('/:id', removeLead);

module.exports = router;
