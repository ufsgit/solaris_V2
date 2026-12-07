const express = require('express');
const { requireAuth, requireAdmin } = require('../../../../middleware/auth.middleware');
const controller = require('./social-accounts.controller');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/', controller.list);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
