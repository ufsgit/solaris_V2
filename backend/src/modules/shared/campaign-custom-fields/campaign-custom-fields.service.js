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
 * Lists campaign custom field mappings via sp_campaign_custom_fields_list.
 */
async function getMappings({ campaignId = null, sectionSearch = '' } = {}) {
  const [results] = await pool.query('CALL sp_campaign_custom_fields_list(?, ?)', [
    campaignId ? Number(campaignId) : null,
    sectionSearch ? sectionSearch.trim() : '',
  ]);
  const rows = results[0] || [];
  return rows.map(mapRow);
}

/**
 * Assigns a custom field to a campaign via sp_campaign_custom_field_create.
 */
async function createMapping({ campaignId, campaignName, fieldId }) {
  const [results] = await pool.query('CALL sp_campaign_custom_field_create(?, ?, ?)', [
    Number(campaignId),
    String(campaignName || '').trim(),
    Number(fieldId),
  ]);
  const row = results[0]?.[0] || null;
  if (row?.duplicate) {
    const err = new Error('This custom field is already assigned to the selected campaign.');
    err.statusCode = 409;
    throw err;
  }
  return mapRow(row);
}

/**
 * Deletes a campaign custom field mapping via sp_campaign_custom_field_delete.
 */
async function deleteMapping(id) {
  const [results] = await pool.query('CALL sp_campaign_custom_field_delete(?)', [Number(id)]);
  return Number(results[0]?.[0]?.affected_rows || 0) > 0;
}

module.exports = {
  getMappings,
  createMapping,
  deleteMapping,
};
