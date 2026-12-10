const express = require('express');
const controller = require('./source.controller');

const router = express.Router();

router.get('/', controller.getSources);
router.post('/', controller.createSource);
router.put('/:sourceId', controller.updateSource);
router.delete('/:sourceId', controller.deleteSource);

module.exports = router;
