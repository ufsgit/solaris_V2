const { pool } = require('../../../../db');

function mapCampaignRow(row) {
  if (!row) return null;
  return {
    campaignId: row.campaign_id,
    campaignName: row.campaign_name,
    enquiryForId: row.enquiry_for_id ?? null,
    enquiryForName: row.enquiry_for_name || '',
    companyId: row.company_id ?? null,
    companyName: row.company_name || '',
    branchId: row.branch_id ?? null,
    branchName: row.branch_name || '',
    departmentId: row.department_id ?? null,
    departmentName: row.department_name || '',
    userId: row.user_id ?? null,
    userName: row.user_name || '',
    useRoundRobin: !row.user_id,
    isActive: Boolean(row.is_active),
  };
}

/**
 * Lists non-deleted campaigns via stored procedure sp_campaigns_list.
 */
async function getCampaigns({ search = '', isActive = null, page = 1, limit = 10 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const activeFlag = isActive === null || isActive === undefined ? null : Number(isActive) ? 1 : 0;

  const [results] = await pool.query('CALL sp_campaigns_list(?, ?, ?, ?)', [
    search ? search.trim() : '',
    activeFlag,
    safePage,
    safeLimit,
  ]);

  const rows = results[0] || [];
  const total = Number(results[1]?.[0]?.total || 0);

  return {
    data: rows.map(mapCampaignRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

/**
 * Creates a campaign via stored procedure sp_campaign_create.
 */
async function createCampaign(payload) {
  const [results] = await pool.query(
    'CALL sp_campaign_create(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      String(payload.campaignName || '').trim(),
      payload.enquiryForId ? Number(payload.enquiryForId) : null,
      payload.enquiryForName ? String(payload.enquiryForName).trim() : null,
      payload.companyId ? Number(payload.companyId) : null,
      payload.companyName ? String(payload.companyName).trim() : null,
      payload.branchId ? Number(payload.branchId) : null,
      payload.branchName ? String(payload.branchName).trim() : null,
      payload.departmentId ? Number(payload.departmentId) : null,
      payload.departmentName ? String(payload.departmentName).trim() : null,
      payload.userId ? Number(payload.userId) : null,
      payload.userId && payload.userName ? String(payload.userName).trim() : null,
      payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0,
    ]
  );

  return mapCampaignRow(results[0]?.[0] || null);
}

/**
 * Updates a campaign via stored procedure sp_campaign_update.
 */
async function updateCampaign(campaignId, payload) {
  const [results] = await pool.query(
    'CALL sp_campaign_update(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      Number(campaignId),
      String(payload.campaignName || '').trim(),
      payload.enquiryForId ? Number(payload.enquiryForId) : null,
      payload.enquiryForName ? String(payload.enquiryForName).trim() : null,
      payload.companyId ? Number(payload.companyId) : null,
      payload.companyName ? String(payload.companyName).trim() : null,
      payload.branchId ? Number(payload.branchId) : null,
      payload.branchName ? String(payload.branchName).trim() : null,
      payload.departmentId ? Number(payload.departmentId) : null,
      payload.departmentName ? String(payload.departmentName).trim() : null,
      payload.userId ? Number(payload.userId) : null,
      payload.userId && payload.userName ? String(payload.userName).trim() : null,
      payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0,
    ]
  );

  return mapCampaignRow(results[0]?.[0] || null);
}

/**
 * Soft-deletes a campaign via stored procedure sp_campaign_delete.
 */
async function deleteCampaign(campaignId) {
  const [results] = await pool.query('CALL sp_campaign_delete(?)', [Number(campaignId)]);
  return Number(results[0]?.[0]?.affected_rows || 0) > 0;
}

/**
 * Resolves the next assignee for a campaign (fixed user or round-robin via sp_campaign_next_assignee).
 */
async function getNextAssignee(campaignId) {
  const [results] = await pool.query('CALL sp_campaign_next_assignee(?)', [Number(campaignId)]);
  const row = results[0]?.[0] || null;
  if (!row) return null;
  return {
    userId: row.user_id ?? null,
    userName: row.user_name || '',
    assignmentMode: row.assignment_mode || 'round_robin',
  };
}

module.exports = {
  getCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getNextAssignee,
};
