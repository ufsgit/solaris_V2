const express = require('express');
const controller = require('./custom-fields.controller');

const router = express.Router();

router.get('/fields', controller.getFields);
router.post('/fields', controller.createField);
router.put('/fields/:fieldId', controller.updateField);
router.delete('/fields/:fieldId', controller.deleteField);

router.get('/ef-mappings', controller.getEfMappings);
router.post('/ef-mappings', controller.createEfMapping);
router.delete('/ef-mappings/:id', controller.deleteEfMapping);

module.exports = router;

