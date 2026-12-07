const express = require('express');
const { authLimiter } = require('../../../middleware/rate-limit.middleware');
const { webLogin } = require('./auth.controller');

const router = express.Router();

router.post('/web_login', authLimiter, webLogin);

module.exports = router;
