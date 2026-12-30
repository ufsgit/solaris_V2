const express = require('express');
const controller = require('./user-warehouse-permissions.controller');

const router = express.Router();

router.get('/', controller.getUserWarehousePermissions);
router.get('/:id', controller.getUserWarehousePermissionById);
router.post('/', controller.createUserWarehousePermission);
router.put('/:id', controller.updateUserWarehousePermission);
router.delete('/:id', controller.deleteUserWarehousePermission);

module.exports = router;
