const express = require('express');
const controller = require('./ef-mappings.controller');

const router = express.Router();

router.get('/', controller.getEfMappings);
router.post('/', controller.createEfMapping);
router.delete('/:id', controller.deleteEfMapping);

module.exports = router;

