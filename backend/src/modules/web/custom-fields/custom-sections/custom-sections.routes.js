const express = require('express');
const controller = require('./custom-sections.controller');

const router = express.Router();

router.get('/sections', controller.getSections);
router.post('/sections', controller.createSection);
router.put('/sections/:sectionId', controller.updateSection);
router.delete('/sections/:sectionId', controller.deleteSection);

module.exports = router;

