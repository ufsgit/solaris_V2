const express = require('express');
const usersController = require('./users.controller');

const router = express.Router();

router.get('/', usersController.getUsers);
router.get('/summary', usersController.getSummary);
router.get('/lookups', usersController.getLookups);
router.get('/:id/permissions', usersController.getUserPermissions);
router.get('/:id', usersController.getUserById);
router.post('/', usersController.createUser);
router.put('/:id', usersController.updateUser);
router.patch('/:id/status', usersController.updateUserStatus);
router.patch('/:id/work-status', usersController.updateUserWorkStatus);
router.put('/:id/permissions', usersController.updateUserPermissions);
router.delete('/:id', usersController.deleteUser);

module.exports = router;
