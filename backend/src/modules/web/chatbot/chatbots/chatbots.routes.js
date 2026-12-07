const express = require('express');
const { requireAuth, requireAdmin } = require('../../../../middleware/auth.middleware');
const controller = require('./chatbots.controller');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/', controller.list);
router.post('/', controller.create);
router.get('/:id', controller.getOne);
router.put('/:id', controller.update);
router.patch('/:id/status', controller.toggleStatus);
router.delete('/:id', controller.remove);
router.post('/:id/test', controller.test);

module.exports = router;
