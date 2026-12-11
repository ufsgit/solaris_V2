const { pool } = require('../../../../db');

function cleanStr(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function importLeadsAndFollowups(rows, user = {}) {
  const payloadJson = JSON.stringify(rows || []);
  const createdByUserId = Number(user.userId || user.id) || 1;
  const createdByUserName = cleanStr(user.name || user.username) || 'System';
  const companyId = Number(user.companyId) || null;
  const companyName = cleanStr(user.companyName) || null;

  const [resultSets] = await pool.query(
    'CALL import_leads_and_followups(?, ?, ?, ?, ?)',
    [payloadJson, createdByUserId, createdByUserName, companyId, companyName]
  );

  const summary =
    Array.isArray(resultSets) && Array.isArray(resultSets[0])
      ? resultSets[0][0]
      : { total_rows: rows.length, inserted_leads: 0, inserted_followups: 0 };

  return summary;
}

module.exports = {
  importLeadsAndFollowups,
};
