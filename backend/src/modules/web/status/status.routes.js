const express = require('express');
const statusController = require('./status.controller');

const router = express.Router();

router.get('/', statusController.getStatuses);
router.get('/lookups', statusController.getLookups);
router.get('/:id', statusController.getStatusById);
router.post('/', statusController.createStatus);
router.put('/:id', statusController.updateStatus);
router.patch('/:id/active', statusController.toggleStatusActive);
router.delete('/:id', statusController.deleteStatus);

module.exports = router;
