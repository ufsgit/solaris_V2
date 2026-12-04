const express = require('express');
const departmentsController = require('./departments.controller');

const router = express.Router();

router.get('/', departmentsController.getDepartments);
router.get('/branches', departmentsController.getBranches);
router.get('/:id', departmentsController.getDepartmentById);
router.post('/', departmentsController.createDepartment);
router.put('/:id', departmentsController.updateDepartment);
router.delete('/:id', departmentsController.deleteDepartment);
router.get('/:id/custom-fields', departmentsController.getDepartmentCustomFields);
router.put('/:id/custom-fields', departmentsController.saveDepartmentCustomFields);

module.exports = router;
