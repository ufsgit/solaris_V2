const express = require('express');
const controller = require('./job-card-photos.controller');

const router = express.Router();

router.get('/', controller.getJobCardPhotos);
router.get('/:id', controller.getJobCardPhotoById);
router.post('/', controller.createJobCardPhoto);
router.put('/:id', controller.updateJobCardPhoto);
router.delete('/:id', controller.deleteJobCardPhoto);

module.exports = router;
