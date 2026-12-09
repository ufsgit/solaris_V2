const { pool } = require('../../../../db');

let customFieldsTableEnsured = false;
let descriptionColumnEnsured = false;

async function ensureDescriptionColumn() {
  if (descriptionColumnEnsured) return;
  const [cols] = await pool.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'departments'
       AND COLUMN_NAME = 'description'
     LIMIT 1`
  );
  if (cols.length === 0) {
    await pool.query('ALTER TABLE departments ADD COLUMN description TEXT NULL AFTER branch_name');
  }
  descriptionColumnEnsured = true;
}

async function ensureDepartmentCustomFieldsTable() {
  if (customFieldsTableEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS department_custom_fields (
      id INT NOT NULL AUTO_INCREMENT,
      department_id INT NOT NULL,
      ef_id INT NOT NULL,
      field_id INT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_dept_ef_field (department_id, ef_id, field_id),
      KEY idx_dcf_department_id (department_id),
      KEY idx_dcf_ef_id (ef_id),
      KEY idx_dcf_field_id (field_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);
  customFieldsTableEnsured = true;
}

function mapDepartmentRow(row) {
  return {
    departmentId: row.department_id,
    departmentName: row.department_name || '',
    companyId: row.company_id,
    companyName: row.company_name || '',
    branchId: row.branch_id,
    branchName: row.branch_name || '',
    description: row.description || '',
    isActive: Boolean(row.is_active),
    isDeleted: Boolean(row.is_deleted),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function listBranches() {
  const [rows] = await pool.query(
    `SELECT
      branch_id AS branchId,
      branch_name AS branchName,
      company_id AS companyId,
      company_name AS companyName
    FROM branches
    WHERE is_deleted = 0 AND is_active = 1
    ORDER BY branch_name ASC, branch_id ASC`
  );
  return rows;
}

async function listDepartments(search = '') {
  await ensureDescriptionColumn();
  const conditions = ['is_deleted = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(department_name LIKE ? OR branch_name LIKE ? OR description LIKE ?)');
    params.push(term, term, term);
  }

  const [rows] = await pool.query(
    `SELECT
      department_id,
      department_name,
      company_id,
      company_name,
      branch_id,
      branch_name,
      description,
      is_active,
      is_deleted,
      created_at,
      updated_at
    FROM departments
    WHERE ${conditions.join(' AND ')}
    ORDER BY department_id DESC`,
    params
  );

  return rows.map(mapDepartmentRow);
}

async function listDepartmentsPaginated({ search = '', page = 1, limit = 10 } = {}) {
  const all = await listDepartments(search);
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const offset = (safePage - 1) * limit;
  const data = all.slice(offset, offset + limit);

  return {
    data,
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
  };
}

async function getDepartmentById(departmentId) {
  await ensureDescriptionColumn();
  const [rows] = await pool.query(
    `SELECT
      department_id,
      department_name,
      company_id,
      company_name,
      branch_id,
      branch_name,
      description,
      is_active,
      is_deleted,
      created_at,
      updated_at
    FROM departments
    WHERE department_id = ? AND is_deleted = 0
    LIMIT 1`,
    [departmentId]
  );

  return rows.length ? mapDepartmentRow(rows[0]) : null;
}

async function resolveBranchAndCompany(branchId) {
  let branch = null;
  if (branchId) {
    const [rows] = await pool.query(
      'SELECT branch_id, branch_name, company_id, company_name FROM branches WHERE branch_id = ? AND is_deleted = 0 LIMIT 1',
      [Number(branchId)]
    );
    branch = rows[0] || null;
  }
  if (!branch) {
    const [rows] = await pool.query(
      'SELECT branch_id, branch_name, company_id, company_name FROM branches WHERE is_deleted = 0 ORDER BY branch_id ASC LIMIT 1'
    );
    branch = rows[0] || null;
  }

  if (!branch) {
    const err = new Error('A valid branch is required to save a department.');
    err.statusCode = 400;
    throw err;
  }

  return {
    branchId: branch.branch_id,
    branchName: branch.branch_name,
    companyId: branch.company_id,
    companyName: branch.company_name,
  };
}

async function createDepartment(payload = {}) {
  await ensureDescriptionColumn();
  const departmentName = String(payload.departmentName || '').trim();
  if (!departmentName) {
    const err = new Error('Department name is required.');
    err.statusCode = 400;
    throw err;
  }

  const refs = await resolveBranchAndCompany(payload.branchId);
  const description = payload.description ? String(payload.description).trim() : null;

  const [result] = await pool.query(
    `INSERT INTO departments (
      department_name,
      company_id,
      company_name,
      branch_id,
      branch_name,
      description,
      is_active,
      is_deleted
    ) VALUES (?, ?, ?, ?, ?, ?, 1, 0)`,
    [
      departmentName,
      refs.companyId,
      refs.companyName,
      refs.branchId,
      refs.branchName,
      description,
    ]
  );

  return getDepartmentById(result.insertId);
}

async function updateDepartment(departmentId, payload = {}) {
  await ensureDescriptionColumn();
  const existing = await getDepartmentById(departmentId);
  if (!existing) return null;

  const departmentName = String(payload.departmentName || '').trim();
  if (!departmentName) {
    const err = new Error('Department name is required.');
    err.statusCode = 400;
    throw err;
  }

  const refs = await resolveBranchAndCompany(payload.branchId || existing.branchId);
  const description = payload.description ? String(payload.description).trim() : null;

  await pool.query(
    `UPDATE departments
    SET department_name = ?,
        company_id = ?,
        company_name = ?,
        branch_id = ?,
        branch_name = ?,
        description = ?
    WHERE department_id = ? AND is_deleted = 0`,
    [
      departmentName,
      refs.companyId,
      refs.companyName,
      refs.branchId,
      refs.branchName,
      description,
      departmentId,
    ]
  );

  return getDepartmentById(departmentId);
}

async function deleteDepartment(departmentId) {
  const [result] = await pool.query(
    'UPDATE departments SET is_deleted = 1 WHERE department_id = ? AND is_deleted = 0',
    [departmentId]
  );
  return result.affectedRows > 0;
}

async function getDepartmentCustomFields(departmentId) {
  const department = await getDepartmentById(departmentId);
  if (!department) return null;

  await ensureDepartmentCustomFieldsTable();

  const [[enquiryFors], [allFields], [selectedRows]] = await Promise.all([
    pool.query(
      `SELECT enquiry_for_id AS id, enquiry_for_name AS name
       FROM enquiry_for
       WHERE is_deleted = 0 AND is_active = 1
       ORDER BY enquiry_for_id ASC`
    ),
    pool.query(
      `SELECT field_id AS id, field_name AS fieldName, field_label AS fieldLabel, field_type AS fieldType
       FROM custom_fields
       WHERE is_deleted = 0 AND is_active = 1
       ORDER BY field_id ASC`
    ),
    pool.query(
      `SELECT dcf.ef_id AS efId, dcf.field_id AS fieldId
       FROM department_custom_fields dcf
       WHERE dcf.department_id = ?
       ORDER BY dcf.id ASC`,
      [departmentId]
    ),
  ]);

  return {
    department,
    enquiryFors,
    availableFields: allFields,
    selections: selectedRows,
  };
}

async function saveDepartmentCustomFields(departmentId, selections = []) {
  const department = await getDepartmentById(departmentId);
  if (!department) return null;

  await ensureDepartmentCustomFieldsTable();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM department_custom_fields WHERE department_id = ?', [
      departmentId,
    ]);

    const cleanPairs = [];
    const seen = new Set();
    for (const item of selections) {
      const efId = Number(item?.efId);
      const fieldId = Number(item?.fieldId);
      if (!Number.isInteger(efId) || efId <= 0 || !Number.isInteger(fieldId) || fieldId <= 0) {
        continue;
      }
      const key = `${efId}:${fieldId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      cleanPairs.push([departmentId, efId, fieldId]);
    }

    if (cleanPairs.length > 0) {
      await conn.query(
        'INSERT INTO department_custom_fields (department_id, ef_id, field_id) VALUES ?',
        [cleanPairs]
      );
    }

    await conn.commit();
    return getDepartmentCustomFields(departmentId);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

module.exports = {
  listBranches,
  listDepartments,
  listDepartmentsPaginated,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentCustomFields,
  saveDepartmentCustomFields,
};
