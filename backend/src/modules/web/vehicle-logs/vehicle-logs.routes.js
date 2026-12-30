const express = require('express');
const controller = require('./vehicle-logs.controller');

const router = express.Router();

router.get('/', controller.getVehicleLogs);
router.get('/:id', controller.getVehicleLogById);
router.post('/', controller.createVehicleLog);
router.put('/:id', controller.updateVehicleLog);
router.delete('/:id', controller.deleteVehicleLog);

module.exports = router;
