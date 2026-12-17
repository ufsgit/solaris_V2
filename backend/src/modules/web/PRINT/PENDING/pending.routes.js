const express = require('express');
const authMiddleware = require('../../../../middleware/auth.middleware');
const { getPendingPrintDataHandler } = require('./pending.controller');

const router = express.Router();

// Auth enforced directly inside web/PRINT/PENDING
router.use(authMiddleware);

router.get('/', getPendingPrintDataHandler);

module.exports = router;
