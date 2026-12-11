const express = require('express');
const {
  listLeadOptions,
  listCustomFieldsByEnquiries,
  getLead,
  addLead,
  editLead,
  removeLead,
} = require('./leads.controller');

const router = express.Router();

router.get('/options', listLeadOptions);
router.get('/custom-fields', listCustomFieldsByEnquiries);
router.get('/:id', getLead);
router.post('/', addLead);
router.put('/:id', editLead);
router.delete('/:id', removeLead);

module.exports = router;
