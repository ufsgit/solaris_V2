const express = require('express');
const controller = require('./companies.controller');

const router = express.Router();

router.get('/', controller.getCompanies);
router.get('/:id', controller.getCompanyDetail);
router.post('/', controller.createCompany);
router.put('/:id', controller.updateCompany);
router.delete('/:id', controller.removeCompany);

router.put('/:id/settings', controller.saveSettings);
router.put('/:id/gst', controller.saveGst);

router.post('/:id/financial-years', controller.saveFinancialYear);
router.put('/:id/financial-years/:fyId', controller.saveFinancialYear);
router.delete('/:id/financial-years/:fyId', controller.removeFinancialYear);

module.exports = router;
