const express = require('express');
const { webLogin, mobileLogin } = require('./auth.controller');

const router = express.Router();

router.post('/web_login', webLogin);
router.post('/mobile_login', mobileLogin);

module.exports = router;
