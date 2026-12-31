const { pool } = require('../../../../db');

function toMySqlDateTime(value) {
  if (!value) return null;
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 19).replace('T', ' ');
}

function formatDateTimeDisplay(value) {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function mapJobCardPhotoRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    jobCardId: Number(row.job_card_id),
    jobCardNo: row.job_card_no || '',
    photoUrl: row.photo_url || '',
    uploadedAt: row.uploaded_at || null,
    uploadedAtDisplay: formatDateTimeDisplay(row.uploaded_at),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted job card photos with optional search, active filter, jobCardId filter, and pagination.
 */
async function getJobCardPhotos({
  search = '',
  isActive = null,
  jobCardId = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['jcp.is_deleted = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(jc.job_card_no LIKE ? OR jcp.photo_url LIKE ?)');
    params.push(term, term);
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('jcp.is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (jobCardId !== null && jobCardId !== undefined && jobCardId !== '') {
    conditions.push('jcp.job_card_id = ?');
    params.push(Number(jobCardId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM job_card_photos jcp
     LEFT JOIN job_cards jc ON jc.id = jcp.job_card_id
     ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      jcp.id,
      jcp.job_card_id,
      jc.job_card_no,
      jcp.photo_url,
      jcp.uploaded_at,
      jcp.is_active,
      jcp.created_at,
      jcp.updated_at
     FROM job_card_photos jcp
     LEFT JOIN job_cards jc ON jc.id = jcp.job_card_id
     ${whereClause}
     ORDER BY jcp.id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: rows.map(mapJobCardPhotoRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted job card photo by ID.
 */
async function getJobCardPhotoById(id) {
  const [rows] = await pool.query(
    `SELECT
      jcp.id,
      jcp.job_card_id,
      jc.job_card_no,
      jcp.photo_url,
      jcp.uploaded_at,
      jcp.is_active,
      jcp.created_at,
      jcp.updated_at
     FROM job_card_photos jcp
     LEFT JOIN job_cards jc ON jc.id = jcp.job_card_id
     WHERE jcp.id = ? AND jcp.is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapJobCardPhotoRow(rows[0]) : null;
}

async function assertJobCardExists(jobCardId) {
  const [[jcRow]] = await pool.query(
    'SELECT id FROM job_cards WHERE id = ? AND is_deleted = 0 LIMIT 1',
    [jobCardId]
  );
  if (!jcRow) {
    const err = new Error('Selected job card was not found.');
    err.statusCode = 400;
    throw err;
  }
}

async function assertNoDuplicatePhoto(jobCardId, photoUrl, excludeId = null) {
  const query = excludeId
    ? 'SELECT id FROM job_card_photos WHERE job_card_id = ? AND photo_url = ? AND is_deleted = 0 AND id <> ? LIMIT 1'
    : 'SELECT id FROM job_card_photos WHERE job_card_id = ? AND photo_url = ? AND is_deleted = 0 LIMIT 1';
  const params = excludeId ? [jobCardId, photoUrl, Number(excludeId)] : [jobCardId, photoUrl];
  const [rows] = await pool.query(query, params);
  if (rows.length > 0) {
    const err = new Error('This photo URL is already attached to the selected job card.');
    err.statusCode = 409;
    throw err;
  }
}

/**
 * Creates a new job card photo record.
 */
async function createJobCardPhoto(payload = {}) {
  const jobCardId = Number(payload.jobCardId);
  const photoUrl = typeof payload.photoUrl === 'string' ? payload.photoUrl.trim() : '';
  const uploadedAt = payload.uploadedAt ? toMySqlDateTime(payload.uploadedAt) : null;
  const isActive = payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0;

  if (!Number.isInteger(jobCardId) || jobCardId <= 0) {
    const err = new Error('Valid jobCardId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!photoUrl) {
    const err = new Error('photoUrl is required.');
    err.statusCode = 400;
    throw err;
  }
  if (photoUrl.length > 500) {
    const err = new Error('photoUrl must not exceed 500 characters.');
    err.statusCode = 400;
    throw err;
  }

  await assertJobCardExists(jobCardId);
  await assertNoDuplicatePhoto(jobCardId, photoUrl);

  let insertRes;
  if (uploadedAt) {
    [insertRes] = await pool.query(
      `INSERT INTO job_card_photos (job_card_id, photo_url, uploaded_at, is_active, is_deleted)
       VALUES (?, ?, ?, ?, 0)`,
      [jobCardId, photoUrl, uploadedAt, isActive]
    );
  } else {
    [insertRes] = await pool.query(
      `INSERT INTO job_card_photos (job_card_id, photo_url, is_active, is_deleted)
       VALUES (?, ?, ?, 0)`,
      [jobCardId, photoUrl, isActive]
    );
  }

  return getJobCardPhotoById(insertRes.insertId);
}

/**
 * Updates an existing non-deleted job card photo record.
 */
async function updateJobCardPhoto(id, payload = {}) {
  const existing = await getJobCardPhotoById(id);
  if (!existing) return null;

  const jobCardId =
    payload.jobCardId !== undefined ? Number(payload.jobCardId) : existing.jobCardId;
  const photoUrl =
    payload.photoUrl !== undefined ? String(payload.photoUrl).trim() : existing.photoUrl;
  const uploadedAt =
    payload.uploadedAt !== undefined
      ? toMySqlDateTime(payload.uploadedAt)
      : toMySqlDateTime(existing.uploadedAt);
  const isActive =
    payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : existing.isActive ? 1 : 0;

  if (!Number.isInteger(jobCardId) || jobCardId <= 0) {
    const err = new Error('Valid jobCardId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!photoUrl) {
    const err = new Error('photoUrl is required.');
    err.statusCode = 400;
    throw err;
  }
  if (photoUrl.length > 500) {
    const err = new Error('photoUrl must not exceed 500 characters.');
    err.statusCode = 400;
    throw err;
  }

  await assertJobCardExists(jobCardId);
  await assertNoDuplicatePhoto(jobCardId, photoUrl, id);

  await pool.query(
    `UPDATE job_card_photos
     SET job_card_id = ?, photo_url = ?, uploaded_at = COALESCE(?, uploaded_at), is_active = ?
     WHERE id = ? AND is_deleted = 0`,
    [jobCardId, photoUrl, uploadedAt, isActive, Number(id)]
  );

  return getJobCardPhotoById(id);
}

/**
 * Soft deletes a job card photo record.
 */
async function deleteJobCardPhoto(id) {
  const [result] = await pool.query(
    'UPDATE job_card_photos SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getJobCardPhotos,
  getJobCardPhotoById,
  createJobCardPhoto,
  updateJobCardPhoto,
  deleteJobCardPhoto,
};
