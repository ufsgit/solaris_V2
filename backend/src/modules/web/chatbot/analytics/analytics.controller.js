const analyticsService = require('./analytics.service');

async function getChatbotStats(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid chatbot ID is required.' });
    }
    const data = await analyticsService.getChatbotAnalytics(req.user.companyId, id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getChatbotStats,
};
