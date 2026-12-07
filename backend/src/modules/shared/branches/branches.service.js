const { pool } = require('../../../../db');

function mapBranchRow(row) {
  return {
    id: row.branch_id,
    branchName: row.branch_name || '',
    companyId: row.company_id,
    companyName: row.company_name || '',
    address: row.address || '',
    phone: row.phone || '',
    pincode: row.pincode || '',
    email: row.email || '',
    contactPerson: row.contact_person || '',
    gstNo: row.gst_no || '',
    panCardNo: row.pan_card_no || '',
    bankName: row.bank_name || '',
    bankHolderName: row.bank_holder_name || '',
    bankAccountNo: row.bank_account_no || '',
    ifscCode: row.ifsc_code || '',
    bankBranch: row.bank_branch || '',
    isActive: Number(row.is_active) === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function cleanStr(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function resolveCompany(companyId, fallbackName = '') {
  const idNum = Number(companyId);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    return null;
  }
  const [rows] = await pool.query(
    `SELECT company_id, company_name
     FROM companies
     WHERE company_id = ? AND is_deleted = 0
     LIMIT 1`,
    [idNum]
  );
  if (rows.length === 0) {
    return null;
  }
  return {
    companyId: rows[0].company_id,
    companyName: rows[0].company_name || fallbackName || '',
  };
}

async function listCompanies() {
  const [rows] = await pool.query(
    `SELECT company_id AS id, company_name AS name
     FROM companies
     WHERE is_deleted = 0
     ORDER BY company_name ASC`
  );
  return rows;
}

async function listBranches() {
  const [rows] = await pool.query(
    `SELECT
       b.branch_id,
       b.branch_name,
       b.company_id,
       COALESCE(c.company_name, b.company_name) AS company_name,
       b.address,
       b.phone,
       b.pincode,
       b.email,
       b.contact_person,
       b.gst_no,
       b.pan_card_no,
       b.bank_name,
       b.bank_holder_name,
       b.bank_account_no,
       b.ifsc_code,
       b.bank_branch,
       b.is_active,
       b.created_at,
       b.updated_at
     FROM branches b
     LEFT JOIN companies c ON c.company_id = b.company_id
     WHERE b.is_deleted = 0
     ORDER BY b.branch_id DESC`
  );
  return rows.map(mapBranchRow);
}

async function getBranchById(id) {
  const [rows] = await pool.query(
    `SELECT
       b.branch_id,
       b.branch_name,
       b.company_id,
       COALESCE(c.company_name, b.company_name) AS company_name,
       b.address,
       b.phone,
       b.pincode,
       b.email,
       b.contact_person,
       b.gst_no,
       b.pan_card_no,
       b.bank_name,
       b.bank_holder_name,
       b.bank_account_no,
       b.ifsc_code,
       b.bank_branch,
       b.is_active,
       b.created_at,
       b.updated_at
     FROM branches b
     LEFT JOIN companies c ON c.company_id = b.company_id
     WHERE b.branch_id = ? AND b.is_deleted = 0
     LIMIT 1`,
    [id]
  );
  return rows.length > 0 ? mapBranchRow(rows[0]) : null;
}

async function createBranch(data) {
  const company = await resolveCompany(data.companyId, data.companyName);
  if (!company) {
    const err = new Error('Selected company was not found.');
    err.statusCode = 400;
    throw err;
  }

  const activeFlag = data.isActive !== undefined ? (data.isActive ? 1 : 0) : 1;

  const [result] = await pool.query(
    `INSERT INTO branches (
       branch_name,
       company_id,
       company_name,
       address,
       phone,
       pincode,
       email,
       contact_person,
       gst_no,
       pan_card_no,
       bank_name,
       bank_holder_name,
       bank_account_no,
       ifsc_code,
       bank_branch,
       is_active,
       is_deleted
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      data.branchName.trim(),
      company.companyId,
      company.companyName,
      cleanStr(data.address),
      cleanStr(data.phone),
      cleanStr(data.pincode),
      cleanStr(data.email),
      cleanStr(data.contactPerson),
      cleanStr(data.gstNo),
      cleanStr(data.panCardNo),
      cleanStr(data.bankName),
      cleanStr(data.bankHolderName),
      cleanStr(data.bankAccountNo),
      cleanStr(data.ifscCode),
      cleanStr(data.bankBranch),
      activeFlag,
    ]
  );

  return getBranchById(result.insertId);
}

async function updateBranch(id, data) {
  const existing = await getBranchById(id);
  if (!existing) {
    return null;
  }

  const company = await resolveCompany(
    data.companyId ?? existing.companyId,
    data.companyName ?? existing.companyName
  );
  if (!company) {
    const err = new Error('Selected company was not found.');
    err.statusCode = 400;
    throw err;
  }

  const activeFlag =
    data.isActive !== undefined
      ? data.isActive
        ? 1
        : 0
      : existing.isActive
      ? 1
      : 0;

  await pool.query(
    `UPDATE branches
     SET branch_name = ?,
         company_id = ?,
         company_name = ?,
         address = ?,
         phone = ?,
         pincode = ?,
         email = ?,
         contact_person = ?,
         gst_no = ?,
         pan_card_no = ?,
         bank_name = ?,
         bank_holder_name = ?,
         bank_account_no = ?,
         ifsc_code = ?,
         bank_branch = ?,
         is_active = ?
     WHERE branch_id = ? AND is_deleted = 0`,
    [
      data.branchName.trim(),
      company.companyId,
      company.companyName,
      cleanStr(data.address),
      cleanStr(data.phone),
      cleanStr(data.pincode),
      cleanStr(data.email),
      cleanStr(data.contactPerson),
      cleanStr(data.gstNo),
      cleanStr(data.panCardNo),
      cleanStr(data.bankName),
      cleanStr(data.bankHolderName),
      cleanStr(data.bankAccountNo),
      cleanStr(data.ifscCode),
      cleanStr(data.bankBranch),
      activeFlag,
      id,
    ]
  );

  return getBranchById(id);
}

async function updateBranchStatus(id, isActive) {
  const activeFlag = isActive ? 1 : 0;
  const [result] = await pool.query(
    `UPDATE branches
     SET is_active = ?
     WHERE branch_id = ? AND is_deleted = 0`,
    [activeFlag, id]
  );
  if (result.affectedRows === 0) {
    const existing = await getBranchById(id);
    if (!existing) {
      return null;
    }
    return existing;
  }
  return getBranchById(id);
}

async function deleteBranch(id) {
  const [result] = await pool.query(
    `UPDATE branches
     SET is_deleted = 1, is_active = 0
     WHERE branch_id = ? AND is_deleted = 0`,
    [id]
  );
  return result.affectedRows > 0;
}

module.exports = {
  listCompanies,
  listBranches,
  getBranchById,
  createBranch,
  updateBranch,
  updateBranchStatus,
  deleteBranch,
};
