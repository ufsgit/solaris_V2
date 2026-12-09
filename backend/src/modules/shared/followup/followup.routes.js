const express = require('express');
const { createFollowup, listFollowups } = require('./followup.controller');

const router = express.Router();

router.post('/', createFollowup);
router.get('/:leadId', listFollowups);

module.exports = router;
