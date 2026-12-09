const express = require('express');
const controller = require('./dropdown.controller');

const router = express.Router();

router.get('/', controller.getDropdownOptions);

module.exports = router;
