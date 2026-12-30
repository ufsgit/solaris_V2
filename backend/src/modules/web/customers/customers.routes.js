const express = require('express');
const controller = require('./customers.controller');

const router = express.Router();

router.get('/', controller.getCustomers);
router.get('/:id', controller.getCustomerById);
router.post('/', controller.createCustomer);
router.put('/:id', controller.updateCustomer);
router.delete('/:id', controller.deleteCustomer);

module.exports = router;
