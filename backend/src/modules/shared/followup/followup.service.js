const { pool } = require('../../../../db');
const { getLeadById } = require('../leads/leads.service');

let procedureEnsured = false;

const CREATE_SP_SQL = `
CREATE PROCEDURE sp_save_lead_followup(
  IN p_lead_id INT,
  IN p_status_name VARCHAR(100),
  IN p_next_follow_up_date DATETIME,
  IN p_branch_name VARCHAR(255),
  IN p_department_name VARCHAR(255),
  IN p_to_user_name VARCHAR(255),
  IN p_by_user_id INT,
  IN p_by_user_name VARCHAR(255),
  IN p_remarks TEXT
)
BEGIN
  DECLARE v_lead_name VARCHAR(255);
  DECLARE v_phone VARCHAR(20);
  DECLARE v_status_id INT DEFAULT NULL;
  DECLARE v_is_follow TINYINT(1) DEFAULT 0;
  DECLARE v_color VARCHAR(20) DEFAULT '#000000';
  DECLARE v_status_type_id INT DEFAULT NULL;
  DECLARE v_status_type_name VARCHAR(100) DEFAULT NULL;
  DECLARE v_branch_id INT DEFAULT NULL;
  DECLARE v_department_id INT DEFAULT NULL;
  DECLARE v_to_user_id INT DEFAULT NULL;
  DECLARE v_follow_up_id INT DEFAULT NULL;

  SELECT lead_name, phone
    INTO v_lead_name, v_phone
    FROM leads
   WHERE lead_id = p_lead_id AND is_deleted = 0
   LIMIT 1;

  IF p_status_name IS NOT NULL AND TRIM(p_status_name) <> '' THEN
    SELECT s.status_id, s.is_follow, COALESCE(s.color, '#000000'), s.status_type_id, st.status_type_name
      INTO v_status_id, v_is_follow, v_color, v_status_type_id, v_status_type_name
      FROM status s
      LEFT JOIN status_types st ON st.status_type_id = s.status_type_id
     WHERE s.status_name = TRIM(p_status_name) AND s.is_deleted = 0
     LIMIT 1;
  END IF;

  IF p_branch_name IS NOT NULL AND TRIM(p_branch_name) <> '' THEN
    SELECT branch_id INTO v_branch_id
      FROM branches
     WHERE branch_name = TRIM(p_branch_name) AND is_deleted = 0
     LIMIT 1;
  END IF;

  IF p_department_name IS NOT NULL AND TRIM(p_department_name) <> '' THEN
    SELECT department_id INTO v_department_id
      FROM departments
     WHERE department_name = TRIM(p_department_name) AND is_deleted = 0
     LIMIT 1;
  END IF;

  IF p_to_user_name IS NOT NULL AND TRIM(p_to_user_name) <> '' THEN
    SELECT user_id INTO v_to_user_id
      FROM users
     WHERE user_name = TRIM(p_to_user_name) AND is_deleted = 0
     LIMIT 1;
  END IF;

  START TRANSACTION;

  INSERT INTO lead_followups (
    lead_id,
    lead_name,
    phone,
    next_follow_up_date,
    follow_up_time,
    by_user_id,
    by_user_name,
    to_user_id,
    to_user_name,
    status_id,
    status_name,
    is_follow,
    color,
    status_type_id,
    status_type_name,
    branch_id,
    branch_name,
    department_id,
    department_name,
    remarks
  ) VALUES (
    p_lead_id,
    v_lead_name,
    v_phone,
    p_next_follow_up_date,
    TIME(p_next_follow_up_date),
    p_by_user_id,
    NULLIF(TRIM(p_by_user_name), ''),
    v_to_user_id,
    NULLIF(TRIM(p_to_user_name), ''),
    v_status_id,
    NULLIF(TRIM(p_status_name), ''),
    COALESCE(v_is_follow, 0),
    v_color,
    v_status_type_id,
    v_status_type_name,
    v_branch_id,
    NULLIF(TRIM(p_branch_name), ''),
    v_department_id,
    NULLIF(TRIM(p_department_name), ''),
    NULLIF(TRIM(p_remarks), '')
  );

  SET v_follow_up_id = LAST_INSERT_ID();

  UPDATE leads
     SET status_id = COALESCE(v_status_id, status_id),
         status_name = COALESCE(NULLIF(TRIM(p_status_name), ''), status_name),
         is_follow = COALESCE(v_is_follow, is_follow),
         color = COALESCE(v_color, color),
         status_type_id = COALESCE(v_status_type_id, status_type_id),
         status_type_name = COALESCE(v_status_type_name, status_type_name),
         branch_id = COALESCE(v_branch_id, branch_id),
         branch_name = COALESCE(NULLIF(TRIM(p_branch_name), ''), branch_name),
         department_id = COALESCE(v_department_id, department_id),
         department_name = COALESCE(NULLIF(TRIM(p_department_name), ''), department_name),
         assigned_to = COALESCE(v_to_user_id, assigned_to),
         assigned_to_name = COALESCE(NULLIF(TRIM(p_to_user_name), ''), assigned_to_name),
         follow_up_date = COALESCE(p_next_follow_up_date, follow_up_date),
         follow_up_count = COALESCE(follow_up_count, 0) + 1,
         loss_reason = COALESCE(NULLIF(TRIM(p_remarks), ''), loss_reason)
   WHERE lead_id = p_lead_id AND is_deleted = 0;

  COMMIT;

  SELECT v_follow_up_id AS follow_up_id;
END
`;

async function ensureFollowupProcedure() {
  if (procedureEnsured) return;
  await pool.query('DROP PROCEDURE IF EXISTS sp_save_lead_followup');
  await pool.query(CREATE_SP_SQL);
  procedureEnsured = true;
}

function normalizeFollowUpDateTime(value) {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed} 00:00:00`;
  }
  const normalized = trimmed.replace('T', ' ');
  return normalized.length === 16 ? `${normalized}:00` : normalized;
}

async function saveLeadFollowup({
  leadId,
  statusName = null,
  followUpDate = null,
  branchName = null,
  departmentName = null,
  employeeName = null,
  byUserId = null,
  byUserName = null,
  remark = null,
}) {
  await ensureFollowupProcedure();

  const normalizedDate = normalizeFollowUpDateTime(followUpDate);
  if (normalizedDate) {
    const [[leadRow]] = await pool.query(
      'SELECT created_at FROM leads WHERE lead_id = ? AND is_deleted = 0 LIMIT 1',
      [leadId]
    );
    if (leadRow && leadRow.created_at) {
      const createdDt = leadRow.created_at instanceof Date ? leadRow.created_at : new Date(leadRow.created_at);
      if (!Number.isNaN(createdDt.getTime())) {
        const createdDateOnly = `${createdDt.getFullYear()}-${String(createdDt.getMonth() + 1).padStart(2, '0')}-${String(createdDt.getDate()).padStart(2, '0')}`;
        if (normalizedDate.slice(0, 10) < createdDateOnly) {
          const err = new Error('Follow-up date cannot be before the lead created date.');
          err.statusCode = 400;
          throw err;
        }
      }
    }
  }
  const [resultSets] = await pool.query(
    'CALL sp_save_lead_followup(?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      leadId,
      statusName || null,
      normalizedDate,
      branchName || null,
      departmentName || null,
      employeeName || null,
      byUserId || null,
      byUserName || null,
      remark || null,
    ]
  );

  const followUpId = resultSets?.[0]?.[0]?.follow_up_id ?? null;
  const updatedLead = await getLeadById(leadId);

  return {
    followUpId,
    lead: updatedLead,
  };
}

async function getLeadFollowups(leadId) {
  const [rows] = await pool.query(
    `SELECT *
       FROM lead_followups
      WHERE lead_id = ?
      ORDER BY entry_date_time DESC, follow_up_id DESC`,
    [leadId]
  );
  return rows;
}

module.exports = {
  saveLeadFollowup,
  getLeadFollowups,
};
