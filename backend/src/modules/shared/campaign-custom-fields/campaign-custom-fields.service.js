const { pool } = require('../../../../db');

function mapRow(row) {
  if (!row) return null;
  return {
    campaignCustomFieldId: row.campaign_custom_field_id,
    campaignId: row.campaign_id,
    campaignName: row.campaign_name || '',
    fieldId: row.field_id,
    fieldName: row.field_name || '',
    sectionId: row.section_id ?? null,
    sectionName: row.section_name || '',
  };
}

/**
 * Lists campaign custom field mappings via direct parameterized SQL.
 */
async function getMappings({ campaignId = null, sectionSearch = '' } = {}) {
  const conditions = ['ccf.is_deleted = 0'];
  const params = [];

  if (campaignId) {
    conditions.push('ccf.campaign_id = ?');
    params.push(Number(campaignId));
  }
  if (sectionSearch && sectionSearch.trim()) {
    conditions.push('cfs.section_name LIKE ?');
    params.push(`%${sectionSearch.trim()}%`);
  }

  const [rows] = await pool.query(
    `SELECT
       ccf.campaign_custom_field_id,
       ccf.campaign_id,
       ccf.campaign_name,
       ccf.field_id,
       cf.field_name,
       cf.section_id,
       COALESCE(cfs.section_name, '') AS section_name
     FROM campaign_custom_fields ccf
     INNER JOIN custom_fields cf
       ON cf.field_id = ccf.field_id AND cf.is_deleted = 0
     LEFT JOIN custom_field_sections cfs
       ON cfs.section_id = cf.section_id AND cfs.is_deleted = 0
     WHERE ${conditions.join(' AND ')}
     ORDER BY ccf.campaign_custom_field_id DESC`,
    params
  );

  return rows.map(mapRow);
}

/**
 * Assigns a custom field to a campaign via direct parameterized SQL.
 */
async function createMapping({ campaignId, campaignName, fieldId }) {
  const cid = Number(campaignId);
  const fid = Number(fieldId);

  const [existing] = await pool.query(
    `SELECT campaign_custom_field_id
     FROM campaign_custom_fields
     WHERE campaign_id = ? AND field_id = ? AND is_deleted = 0
     LIMIT 1`,
    [cid, fid]
  );

  if (existing.length > 0) {
    const err = new Error('This custom field is already assigned to the selected campaign.');
    err.statusCode = 409;
    throw err;
  }

  const [result] = await pool.query(
    `INSERT INTO campaign_custom_fields (campaign_id, campaign_name, field_id, is_deleted)
     VALUES (?, ?, ?, 0)`,
    [cid, String(campaignName || '').trim(), fid]
  );

  const [rows] = await pool.query(
    `SELECT
       ccf.campaign_custom_field_id,
       ccf.campaign_id,
       ccf.campaign_name,
       ccf.field_id,
       cf.field_name,
       cf.section_id,
       COALESCE(cfs.section_name, '') AS section_name
     FROM campaign_custom_fields ccf
     INNER JOIN custom_fields cf ON cf.field_id = ccf.field_id
     LEFT JOIN custom_field_sections cfs ON cfs.section_id = cf.section_id
     WHERE ccf.campaign_custom_field_id = ?
     LIMIT 1`,
    [result.insertId]
  );

  return mapRow(rows[0] || null);
}

/**
 * Soft-deletes a campaign custom field mapping via direct parameterized SQL.
 */
async function deleteMapping(id) {
  const [result] = await pool.query(
    'UPDATE campaign_custom_fields SET is_deleted = 1 WHERE campaign_custom_field_id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getMappings,
  createMapping,
  deleteMapping,
};
