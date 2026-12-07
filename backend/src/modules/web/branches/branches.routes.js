const express = require('express');
const branchesController = require('./branches.controller');

const router = express.Router();

router.get('/', branchesController.getBranches);
router.get('/companies', branchesController.getCompanies);
router.get('/:id', branchesController.getBranchById);
router.post('/', branchesController.createBranch);
router.put('/:id', branchesController.updateBranch);
router.patch('/:id/status', branchesController.updateBranchStatus);
router.delete('/:id', branchesController.deleteBranch);

module.exports = router;
