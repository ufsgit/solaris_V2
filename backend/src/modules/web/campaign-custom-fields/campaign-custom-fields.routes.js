const express = require('express');
const controller = require('./campaign-custom-fields.controller');

const router = express.Router();

router.get('/', controller.getMappings);
router.post('/', controller.createMapping);
router.delete('/:id', controller.deleteMapping);

module.exports = router;
