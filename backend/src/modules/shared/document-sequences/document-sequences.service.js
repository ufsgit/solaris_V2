const { pool } = require('../../../../db');

function mapDocumentSequenceRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    docType: row.doc_type,
    prefix: row.prefix ?? '',
    nextNumber: Number(row.next_number ?? 1),
    fyCode: row.fy_code,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted document sequences with optional search, status filter, company filter, and pagination.
 */
async function getDocumentSequences({
  search = '',
  isActive = null,
  companyId = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['is_deleted = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(doc_type LIKE ? OR company_name LIKE ? OR prefix LIKE ? OR fy_code LIKE ?)');
    params.push(term, term, term, term);
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('company_id = ?');
    params.push(Number(companyId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM document_sequences ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      doc_type,
      prefix,
      next_number,
      fy_code,
      is_active,
      created_at,
      updated_at
     FROM document_sequences
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapDocumentSequenceRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted document sequence by ID.
 */
async function getDocumentSequenceById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      doc_type,
      prefix,
      next_number,
      fy_code,
      is_active,
      created_at,
      updated_at
     FROM document_sequences
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapDocumentSequenceRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const companyName =
    typeof payload.companyName === 'string' && payload.companyName.trim()
      ? payload.companyName.trim()
      : null;
  const docType = String(payload.docType || '').trim();
  const prefix =
    payload.prefix !== undefined && payload.prefix !== null ? String(payload.prefix).trim() : '';
  const nextNumber =
    payload.nextNumber !== undefined && payload.nextNumber !== null && payload.nextNumber !== ''
      ? Number(payload.nextNumber)
      : 1;
  const fyCode = String(payload.fyCode || '').trim();
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!docType || docType.length > 50) {
    const err = new Error('Document type is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (prefix.length > 20) {
    const err = new Error('Prefix must be at most 20 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(nextNumber) || nextNumber < 1) {
    const err = new Error('nextNumber must be a positive integer (>= 1).');
    err.statusCode = 400;
    throw err;
  }
  if (!fyCode || fyCode.length > 20) {
    const err = new Error('FY code is required (max 20 characters).');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    companyName,
    docType,
    prefix,
    nextNumber,
    fyCode,
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Document sequence already exists for this company, doc type, and FY code.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid companyId (referenced company not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new document sequence (or restores a soft-deleted row with same company_id + doc_type + fy_code).
 */
async function createDocumentSequence(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [existing] = await pool.query(
    `SELECT id, is_deleted
     FROM document_sequences
     WHERE company_id = ? AND doc_type = ? AND fy_code = ?
     LIMIT 1`,
    [data.companyId, data.docType, data.fyCode]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE document_sequences
           SET company_name = ?, prefix = ?, next_number = ?, is_active = ?, is_deleted = 0
           WHERE id = ?`,
          [data.companyName, data.prefix, data.nextNumber, data.isActive, existing[0].id]
        );
        return getDocumentSequenceById(existing[0].id);
      }
      const err = new Error(
        'Document sequence already exists for this company, doc type, and FY code.'
      );
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO document_sequences (
        company_id,
        company_name,
        doc_type,
        prefix,
        next_number,
        fy_code,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.companyId,
        data.companyName,
        data.docType,
        data.prefix,
        data.nextNumber,
        data.fyCode,
        data.isActive,
      ]
    );
    return getDocumentSequenceById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted document sequence.
 */
async function updateDocumentSequence(id, payload = {}) {
  const existing = await getDocumentSequenceById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  const [dups] = await pool.query(
    `SELECT id
     FROM document_sequences
     WHERE company_id = ? AND doc_type = ? AND fy_code = ? AND id <> ?
     LIMIT 1`,
    [data.companyId, data.docType, data.fyCode, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error(
      'Document sequence already exists for this company, doc type, and FY code.'
    );
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE document_sequences
       SET
        company_id = ?,
        company_name = ?,
        doc_type = ?,
        prefix = ?,
        next_number = ?,
        fy_code = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.companyId,
        data.companyName,
        data.docType,
        data.prefix,
        data.nextNumber,
        data.fyCode,
        data.isActive,
        Number(id),
      ]
    );
    return getDocumentSequenceById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a document sequence by ID.
 */
async function deleteDocumentSequence(id) {
  const [result] = await pool.query(
    'UPDATE document_sequences SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getDocumentSequences,
  getDocumentSequenceById,
  createDocumentSequence,
  updateDocumentSequence,
  deleteDocumentSequence,
};
