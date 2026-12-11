const questionsService = require('../../../shared/chatbot-questions/chatbot-questions.service');

async function getQuestions(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await questionsService.getQuestions({ search, isActive, page, limit });
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching chatbot questions:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load chatbot questions.' });
  }
}

async function createQuestion(req, res) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      return res.status(400).json({ success: false, message: 'Question name is required.' });
    }

    const created = await questionsService.createQuestion({
      name,
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating chatbot question:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to create question.' });
  }
}

async function updateQuestion(req, res) {
  try {
    const id = Number(req.params?.id);
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!id || !name) {
      return res.status(400).json({ success: false, message: 'Invalid question data.' });
    }

    const updated = await questionsService.updateQuestion(id, {
      name,
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Question not found.' });
    }

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating chatbot question:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update question.' });
  }
}

async function deleteQuestion(req, res) {
  try {
    const id = Number(req.params?.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid question ID.' });
    }

    const deleted = await questionsService.deleteQuestion(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Question not found.' });
    }

    return res.status(200).json({ success: true, data: null });
  } catch (error) {
    console.error('Error deleting chatbot question:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete question.' });
  }
}

module.exports = {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};
