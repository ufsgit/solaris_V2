const express = require('express');
const enquiryForController = require('./enquiry-for.controller');

const router = express.Router();

router.get('/', enquiryForController.getEnquiryFor);
router.post('/', enquiryForController.createEnquiryFor);
router.put('/:id', enquiryForController.updateEnquiryFor);
router.delete('/:id', enquiryForController.deleteEnquiryFor);

module.exports = router;
