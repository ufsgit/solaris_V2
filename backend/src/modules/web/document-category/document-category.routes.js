const express = require('express');
const documentCategoryController = require('./document-category.controller');

const router = express.Router();

router.get('/', documentCategoryController.getCategories);
router.post('/', documentCategoryController.createCategory);
router.put('/:id', documentCategoryController.updateCategory);
router.delete('/:id', documentCategoryController.deleteCategory);

module.exports = router;
