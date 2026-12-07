const express = require('express');
const {
  listLeadOptions,
  getLead,
  addLead,
  editLead,
  removeLead,
} = require('./leads.controller');

const router = express.Router();

router.get('/options', listLeadOptions);
router.get('/:id', getLead);
router.post('/', addLead);
router.put('/:id', editLead);
router.delete('/:id', removeLead);

module.exports = router;
