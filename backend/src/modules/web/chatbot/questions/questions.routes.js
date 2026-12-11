const express = require('express');
const controller = require('./questions.controller');

const router = express.Router();

router.get('/', controller.getQuestions);
router.post('/', controller.createQuestion);
router.put('/:id', controller.updateQuestion);
router.delete('/:id', controller.deleteQuestion);

module.exports = router;
