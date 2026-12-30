const express = require('express');
const controller = require('./job-cards.controller');

const router = express.Router();

router.get('/', controller.getJobCards);
router.get('/:id', controller.getJobCardById);
router.post('/', controller.createJobCard);
router.put('/:id', controller.updateJobCard);
router.delete('/:id', controller.deleteJobCard);

module.exports = router;
