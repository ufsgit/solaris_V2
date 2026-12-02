const express = require('express');
const { webLogin } = require('./auth.controller');

const router = express.Router();

router.post('/web_login', webLogin);

module.exports = router;
