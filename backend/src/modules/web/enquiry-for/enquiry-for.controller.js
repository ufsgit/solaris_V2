const enquiryForService = require('../../shared/enquiry-for/enquiry-for.service');

async function getEnquiryFor(req, res) {
  try {
    const items = await enquiryForService.listEnquiryFor();
    return res.status(200).json({ success: true, data: items });
  } catch (error) {
    console.error('Error listing enquiry types:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load enquiry types.',
    });
  }
}

async function createEnquiryFor(req, res) {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) {
    return res.status(400).json({
      success: false,
      message: 'Enquiry for name is required.',
    });
  }
  if (name.length > 500) {
    return res.status(400).json({
      success: false,
      message: 'Enquiry for name must be 500 characters or fewer.',
    });
  }

  const isActive =
    req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true;

  try {
    const item = await enquiryForService.createEnquiryFor(name, isActive);
    return res.status(201).json({
      success: true,
      message: `${item.name} added successfully.`,
      data: item,
    });
  } catch (error) {
    console.error('Error creating enquiry type:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to add enquiry type.',
    });
  }
}

async function updateEnquiryFor(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid enquiry type ID.',
    });
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) {
    return res.status(400).json({
      success: false,
      message: 'Enquiry for name is required.',
    });
  }
  if (name.length > 500) {
    return res.status(400).json({
      success: false,
      message: 'Enquiry for name must be 500 characters or fewer.',
    });
  }

  const isActive =
    req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true;

  try {
    const item = await enquiryForService.updateEnquiryFor(id, name, isActive);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry type not found.',
      });
    }
    return res.status(200).json({
      success: true,
      message: `${item.name} updated successfully.`,
      data: item,
    });
  } catch (error) {
    console.error('Error updating enquiry type:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update enquiry type.',
    });
  }
}

async function deleteEnquiryFor(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid enquiry type ID.',
    });
  }

  try {
    const deleted = await enquiryForService.deleteEnquiryFor(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry type not found.',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Enquiry type deleted.',
    });
  } catch (error) {
    console.error('Error deleting enquiry type:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete enquiry type.',
    });
  }
}

module.exports = {
  getEnquiryFor,
  createEnquiryFor,
  updateEnquiryFor,
  deleteEnquiryFor,
};
