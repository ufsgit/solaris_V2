const { pool } = require('../../../../db');
const { withTransaction } = require('../../../utils/sp.util');

function mapCampaignRow(row) {
  if (!row) return null;
  return {
    campaignId: row.campaign_id,
    campaignName: row.campaign_name,
    sourceId: row.source_id ?? null,
    sourceName: row.source_name || '',
    statusId: row.status_id ?? null,
    statusName: row.status_name || '',
    priorityId: row.priority_id ?? null,
    priorityName: row.priority_name || '',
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

const CAMPAIGN_SELECT = `
  SELECT
    campaign_id, campaign_name,
    source_id, source_name,
    status_id, status_name,
    priority_id, priority_name,
    enquiry_for_id, enquiry_for_name,
    company_id, company_name,
    branch_id, branch_name,
    department_id, department_name,
    user_id, user_name,
    is_active
  FROM campaigns
`;

async function resolveCampaignMeta(payload) {
  let companyId = payload.companyId ? Number(payload.companyId) : null;
  let companyName = payload.companyName ? String(payload.companyName).trim() : null;

  if (!companyId && payload.branchId) {
    const [[branchRow]] = await pool.query(
      'SELECT company_id, company_name FROM branches WHERE branch_id = ? AND is_deleted = 0 LIMIT 1',
      [Number(payload.branchId)]
    );
    if (branchRow?.company_id) {
      companyId = branchRow.company_id;
      companyName = branchRow.company_name || companyName;
    }
  }

  if (companyId && !companyName) {
    const [[coRow]] = await pool.query(
      'SELECT company_name FROM companies WHERE company_id = ? AND is_deleted = 0 LIMIT 1',
      [companyId]
    );
    companyName = coRow?.company_name || null;
  }

  if (!companyId) {
    const [[firstCo]] = await pool.query(
      'SELECT company_id, company_name FROM companies WHERE is_deleted = 0 ORDER BY company_id ASC LIMIT 1'
    );
    if (firstCo) {
      companyId = firstCo.company_id;
      companyName = firstCo.company_name || null;
    }
  }

  let statusId = payload.statusId ? Number(payload.statusId) : null;
  let statusName = payload.statusName ? String(payload.statusName).trim() : null;

  if (statusId && !statusName) {
    const [[stRow]] = await pool.query(
      'SELECT status_name FROM status WHERE status_id = ? AND is_deleted = 0 LIMIT 1',
      [statusId]
    );
    statusName = stRow?.status_name || null;
  } else if (!statusId && statusName) {
    const [[stRow]] = await pool.query(
      'SELECT status_id FROM status WHERE status_name = ? AND is_deleted = 0 LIMIT 1',
      [statusName]
    );
    statusId = stRow?.status_id ?? null;
  }

  if (!statusId) {
    const [[defaultSt]] = await pool.query(
      `SELECT status_id, status_name
       FROM status
       WHERE is_deleted = 0 AND is_active = 1 AND view_in_id = 1
       ORDER BY sequence ASC, status_id ASC
       LIMIT 1`
    );
    if (defaultSt) {
      statusId = defaultSt.status_id;
      statusName = defaultSt.status_name || null;
    }
  }

  const userId = payload.userId ? Number(payload.userId) : null;
  let userName = userId && payload.userName ? String(payload.userName).trim() : null;
  if (userId && !userName) {
    const [[userRow]] = await pool.query(
      'SELECT user_name FROM users WHERE user_id = ? AND is_deleted = 0 LIMIT 1',
      [userId]
    );
    userName = userRow?.user_name || null;
  }

  let priorityId = payload.priorityId ? Number(payload.priorityId) : null;
  let priorityName = payload.priorityName ? String(payload.priorityName).trim() : null;
  if (priorityId && !priorityName) {
    const [[prRow]] = await pool.query(
      'SELECT priority_name FROM priorities WHERE priority_id = ? AND is_deleted = 0 LIMIT 1',
      [priorityId]
    );
    priorityName = prRow?.priority_name || null;
  } else if (!priorityId && priorityName) {
    const [[prRow]] = await pool.query(
      'SELECT priority_id FROM priorities WHERE priority_name = ? AND is_deleted = 0 LIMIT 1',
      [priorityName]
    );
    priorityId = prRow?.priority_id ?? null;
  }

  let enquiryForId = payload.enquiryForId ? Number(payload.enquiryForId) : null;
  let enquiryForName = payload.enquiryForName ? String(payload.enquiryForName).trim() : null;
  if (enquiryForId && !enquiryForName) {
    const [[efRow]] = await pool.query(
      'SELECT enquiry_for_name FROM enquiry_for WHERE enquiry_for_id = ? AND is_deleted = 0 LIMIT 1',
      [enquiryForId]
    );
    enquiryForName = efRow?.enquiry_for_name || null;
  } else if (!enquiryForId && enquiryForName) {
    const [[efRow]] = await pool.query(
      'SELECT enquiry_for_id FROM enquiry_for WHERE enquiry_for_name = ? AND is_deleted = 0 LIMIT 1',
      [enquiryForName]
    );
    enquiryForId = efRow?.enquiry_for_id ?? null;
  }

  return {
    companyId,
    companyName,
    statusId,
    statusName,
    priorityId,
    priorityName,
    enquiryForId,
    enquiryForName,
    userId,
    userName,
  };
}

/**
 * Lists non-deleted campaigns via direct parameterized SQL.
 */
async function getCampaigns({ search = '', isActive = null, page = 1, limit = 10 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['is_deleted = 0'];
  const params = [];

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }
  if (search && search.trim()) {
    conditions.push('campaign_name LIKE ?');
    params.push(`%${search.trim()}%`);
  }

  const whereClause = conditions.join(' AND ');

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM campaigns WHERE ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);

  const [rows] = await pool.query(
    `${CAMPAIGN_SELECT}
     WHERE ${whereClause}
     ORDER BY campaign_id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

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
 * Creates a campaign via direct parameterized SQL.
 */
async function createCampaign(payload) {
  const meta = await resolveCampaignMeta(payload);
  const [result] = await pool.query(
    `INSERT INTO campaigns (
       campaign_name,
       source_id, source_name,
       status_id, status_name,
       priority_id, priority_name,
       enquiry_for_id, enquiry_for_name,
       company_id, company_name,
       branch_id, branch_name,
       department_id, department_name,
       user_id, user_name,
       is_active, is_deleted
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      String(payload.campaignName || '').trim(),
      payload.sourceId ? Number(payload.sourceId) : null,
      payload.sourceName ? String(payload.sourceName).trim() : null,
      meta.statusId,
      meta.statusName,
      meta.priorityId,
      meta.priorityName,
      meta.enquiryForId,
      meta.enquiryForName,
      meta.companyId,
      meta.companyName,
      payload.branchId ? Number(payload.branchId) : null,
      payload.branchName ? String(payload.branchName).trim() : null,
      payload.departmentId ? Number(payload.departmentId) : null,
      payload.departmentName ? String(payload.departmentName).trim() : null,
      meta.userId,
      meta.userName,
      payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0,
    ]
  );

  const [rows] = await pool.query(
    `${CAMPAIGN_SELECT} WHERE campaign_id = ? LIMIT 1`,
    [result.insertId]
  );
  return mapCampaignRow(rows[0] || null);
}

/**
 * Updates a campaign via direct parameterized SQL.
 */
async function updateCampaign(campaignId, payload) {
  const id = Number(campaignId);
  const meta = await resolveCampaignMeta(payload);
  const [result] = await pool.query(
    `UPDATE campaigns
     SET
       campaign_name = ?,
       source_id = ?,
       source_name = ?,
       status_id = ?,
       status_name = ?,
       priority_id = ?,
       priority_name = ?,
       enquiry_for_id = ?,
       enquiry_for_name = ?,
       company_id = ?,
       company_name = ?,
       branch_id = ?,
       branch_name = ?,
       department_id = ?,
       department_name = ?,
       user_id = ?,
       user_name = ?,
       is_active = ?
     WHERE campaign_id = ? AND is_deleted = 0`,
    [
      String(payload.campaignName || '').trim(),
      payload.sourceId ? Number(payload.sourceId) : null,
      payload.sourceName ? String(payload.sourceName).trim() : null,
      meta.statusId,
      meta.statusName,
      meta.priorityId,
      meta.priorityName,
      meta.enquiryForId,
      meta.enquiryForName,
      meta.companyId,
      meta.companyName,
      payload.branchId ? Number(payload.branchId) : null,
      payload.branchName ? String(payload.branchName).trim() : null,
      payload.departmentId ? Number(payload.departmentId) : null,
      payload.departmentName ? String(payload.departmentName).trim() : null,
      meta.userId,
      meta.userName,
      payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0,
      id,
    ]
  );

  if (result.affectedRows === 0) return null;

  const [rows] = await pool.query(
    `${CAMPAIGN_SELECT} WHERE campaign_id = ? AND is_deleted = 0 LIMIT 1`,
    [id]
  );
  return mapCampaignRow(rows[0] || null);
}

/**
 * Soft-deletes a campaign via direct parameterized SQL.
 */
async function deleteCampaign(campaignId) {
  const [result] = await pool.query(
    'UPDATE campaigns SET is_deleted = 1, is_active = 0 WHERE campaign_id = ? AND is_deleted = 0',
    [Number(campaignId)]
  );
  return result.affectedRows > 0;
}

/**
 * Resolves the next assignee for a campaign (fixed user or round-robin) in Node.
 */
async function getNextAssignee(campaignId) {
  const id = Number(campaignId);
  return withTransaction(async (conn) => {
    const [[campaign]] = await conn.query(
      `SELECT user_id, user_name, department_id, branch_id, last_assigned_user_id
       FROM campaigns
       WHERE campaign_id = ? AND is_deleted = 0 AND is_active = 1
       LIMIT 1`,
      [id]
    );
    if (!campaign) return null;

    if (campaign.user_id) {
      return {
        userId: campaign.user_id,
        userName: campaign.user_name || '',
        assignmentMode: 'fixed',
      };
    }

    const conditions = ['is_deleted = 0', 'is_active = 1'];
    const baseParams = [];
    if (campaign.department_id) {
      conditions.push('department_id = ?');
      baseParams.push(campaign.department_id);
    }
    if (campaign.branch_id) {
      conditions.push('branch_id = ?');
      baseParams.push(campaign.branch_id);
    }

    let nextUser = null;
    if (campaign.last_assigned_user_id) {
      const [afterRows] = await conn.query(
        `SELECT user_id, user_name
         FROM users
         WHERE ${conditions.join(' AND ')} AND user_id > ?
         ORDER BY user_id ASC
         LIMIT 1`,
        [...baseParams, campaign.last_assigned_user_id]
      );
      nextUser = afterRows[0] || null;
    }

    if (!nextUser) {
      const [wrapRows] = await conn.query(
        `SELECT user_id, user_name
         FROM users
         WHERE ${conditions.join(' AND ')}
         ORDER BY user_id ASC
         LIMIT 1`,
        baseParams
      );
      nextUser = wrapRows[0] || null;
    }

    if (!nextUser) return null;

    await conn.query(
      'UPDATE campaigns SET last_assigned_user_id = ? WHERE campaign_id = ?',
      [nextUser.user_id, id]
    );

    return {
      userId: nextUser.user_id,
      userName: nextUser.user_name || '',
      assignmentMode: 'round_robin',
    };
  });
}

module.exports = {
  getCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getNextAssignee,
};
