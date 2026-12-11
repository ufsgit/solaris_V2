const { pool } = require('../../../../db');

function cleanStr(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeKey(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

async function validateImportRows(rows) {
  const [existingPhones] = await pool.query(
    "SELECT TRIM(phone) AS phone FROM leads WHERE is_deleted = 0 AND phone IS NOT NULL AND TRIM(phone) <> ''"
  );
  const [sources] = await pool.query('SELECT TRIM(source_name) AS name FROM lead_source');
  const [statuses] = await pool.query('SELECT TRIM(status_name) AS name FROM status');
  const [priorities] = await pool.query('SELECT TRIM(priority_name) AS name FROM priorities');

  const phoneSet = new Set(existingPhones.map((r) => String(r.phone).trim()));
  const seenInSheet = new Set();
  const sourceSet = new Set(sources.map((r) => normalizeKey(r.name)));
  const statusSet = new Set(statuses.map((r) => normalizeKey(r.name)));
  const prioritySet = new Set(priorities.map((r) => normalizeKey(r.name)));

  const duplicates = [];
  const missingMasters = [];
  const validRows = [];

  for (const row of rows) {
    const rowNumber = row._rowNumber || 0;
    const phone = row.phone ? String(row.phone).trim() : '';

    if (phone && (phoneSet.has(phone) || seenInSheet.has(phone))) {
      duplicates.push({
        rowNumber,
        leadName: row.lead_name || '',
        phone,
      });
      continue;
    }

    if (phone) {
      seenInSheet.add(phone);
    }

    let hasMissingMaster = false;

    if (row.source_name && !sourceSet.has(normalizeKey(row.source_name))) {
      missingMasters.push({
        rowNumber,
        field: 'source_name',
        value: row.source_name,
      });
      hasMissingMaster = true;
    }
    if (row.status_name && !statusSet.has(normalizeKey(row.status_name))) {
      missingMasters.push({
        rowNumber,
        field: 'status_name',
        value: row.status_name,
      });
      hasMissingMaster = true;
    }
    if (row.priority_name && !prioritySet.has(normalizeKey(row.priority_name))) {
      missingMasters.push({
        rowNumber,
        field: 'priority_name',
        value: row.priority_name,
      });
      hasMissingMaster = true;
    }

    if (!hasMissingMaster) {
      validRows.push(row);
    }
  }

  return { validRows, duplicates, missingMasters };
}

async function importLeadsAndFollowups(rows, user = {}) {
  const { validRows, duplicates, missingMasters } = await validateImportRows(rows || []);

  let summary = {
    total_rows: rows.length,
    inserted_leads: 0,
    inserted_followups: 0,
  };

  if (validRows.length > 0) {
    const payloadJson = JSON.stringify(validRows);
    const createdByUserId = Number(user.userId || user.id) || 1;
    const createdByUserName = cleanStr(user.name || user.username) || 'System';
    const companyId = Number(user.companyId) || null;
    const companyName = cleanStr(user.companyName) || null;

    const [resultSets] = await pool.query(
      'CALL import_leads_and_followups(?, ?, ?, ?, ?)',
      [payloadJson, createdByUserId, createdByUserName, companyId, companyName]
    );

    if (Array.isArray(resultSets) && Array.isArray(resultSets[0]) && resultSets[0][0]) {
      summary = resultSets[0][0];
    }
  }

  return {
    total_rows: rows.length,
    inserted_leads: Number(summary.inserted_leads) || 0,
    inserted_followups: Number(summary.inserted_followups) || 0,
    skipped_duplicates: duplicates.length,
    duplicates,
    missingMasters,
  };
}

module.exports = {
  importLeadsAndFollowups,
};
