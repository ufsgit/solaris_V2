const express = require('express');
const { fetchDropdownOptions } = require('./dropdown.controller');

const router = express.Router();

router.get('/', fetchDropdownOptions);

module.exports = router;

