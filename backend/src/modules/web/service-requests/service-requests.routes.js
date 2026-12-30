const express = require('express');
const controller = require('./service-requests.controller');

const router = express.Router();

router.get('/', controller.getServiceRequests);
router.get('/:id', controller.getServiceRequestById);
router.post('/', controller.createServiceRequest);
router.put('/:id', controller.updateServiceRequest);
router.delete('/:id', controller.deleteServiceRequest);

module.exports = router;
