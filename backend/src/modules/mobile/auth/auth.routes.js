const express = require('express');
const { mobileLogin } = require('./auth.controller');

const router = express.Router();

router.post('/mobile_login', mobileLogin);

module.exports = router;
