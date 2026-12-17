const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const { pool } = require('../../../../db');
const { UPLOAD_DIR } = require('../../../config/upload');

function parsePositiveInt(raw) {
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function resolveUserFromRequest(req) {
  if (req.user) return req.user;
  const authHeader = req.headers?.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const secret = process.env.JWT_SECRET || 'solaris-secret-key';
    return jwt.verify(token, secret);
  } catch {
    return null;
  }
}

function mapLeadDocumentRow(row) {
  return {
    leadDocumentId: row.lead_document_id,
    leadId: row.lead_id,
    phone: row.phone || '',
    documentTypeId: row.document_type_id,
    documentTypeName: row.document_type_name || '',
    documentName: row.document_name || '',
    documentPath: row.document_path || '',
    uploadedByUserId: row.uploaded_by_user_id,
    uploadedByUserName: row.uploaded_by_user_name || '',
    uploadedAt: row.uploaded_at,
  };
}

async function listLeadDocuments(req, res) {
  const leadId = parsePositiveInt(req.params.leadId);
  if (!leadId) {
    return res.status(400).json({ success: false, message: 'Invalid lead ID.' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT lead_document_id,
              lead_id,
              phone,
              document_type_id,
              document_type_name,
              document_name,
              document_path,
              uploaded_by_user_id,
              uploaded_by_user_name,
              uploaded_at
       FROM lead_documents
       WHERE lead_id = ?
       ORDER BY uploaded_at DESC, lead_document_id DESC`,
      [leadId]
    );

    return res.status(200).json({
      success: true,
      message: 'Lead documents loaded successfully.',
      data: (rows || []).map(mapLeadDocumentRow),
    });
  } catch (error) {
    console.error('Error loading lead documents:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load lead documents.' });
  }
}

async function uploadLeadDocument(req, res) {
  const leadId = parsePositiveInt(req.params.leadId);
  if (!leadId) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }
    return res.status(400).json({ success: false, message: 'Invalid lead ID.' });
  }

  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Document file is required.' });
  }

  try {
    const [leadRows] = await pool.query(
      'SELECT lead_id, phone FROM leads WHERE lead_id = ? AND is_deleted = 0 LIMIT 1',
      [leadId]
    );
    if (!leadRows.length) {
      if (fs.existsSync(req.file.path)) fs.unlink(req.file.path, () => {});
      return res.status(404).json({ success: false, message: 'Lead not found.' });
    }
    const lead = leadRows[0];

    const requestedTypeId = parsePositiveInt(req.body?.documentTypeId);
    let docType = null;
    if (requestedTypeId) {
      const [dtRows] = await pool.query(
        'SELECT document_type_id, document_type_name FROM document_types WHERE document_type_id = ? AND is_deleted = 0 LIMIT 1',
        [requestedTypeId]
      );
      docType = dtRows[0] || null;
    }
    if (!docType) {
      const [dtRows] = await pool.query(
        'SELECT document_type_id, document_type_name FROM document_types WHERE is_deleted = 0 ORDER BY document_type_id ASC LIMIT 1'
      );
      docType = dtRows[0] || null;
    }
    if (!docType) {
      await pool.query(
        `INSERT INTO document_types (document_type_name, is_active, is_deleted)
         VALUES ('General', 1, 0)
         ON DUPLICATE KEY UPDATE is_active = 1, is_deleted = 0`
      );
      const [dtRows] = await pool.query(
        "SELECT document_type_id, document_type_name FROM document_types WHERE document_type_name = 'General' LIMIT 1"
      );
      docType = dtRows[0] || null;
    }

    const authUser = resolveUserFromRequest(req);
    const requestedUserId = parsePositiveInt(authUser?.userId || authUser?.id);
    let uploader = null;
    if (requestedUserId) {
      const [userRows] = await pool.query(
        'SELECT user_id, user_name FROM users WHERE user_id = ? AND is_deleted = 0 LIMIT 1',
        [requestedUserId]
      );
      uploader = userRows[0] || null;
    }
    if (!uploader) {
      const [userRows] = await pool.query(
        'SELECT user_id, user_name FROM users WHERE is_deleted = 0 ORDER BY user_id ASC LIMIT 1'
      );
      uploader = userRows[0] || null;
    }
    if (!uploader) {
      if (fs.existsSync(req.file.path)) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, message: 'Valid uploader user not found.' });
    }

    const documentPath = `/uploads/lead_document/${req.file.filename}`;
    const documentName =
      typeof req.body?.documentName === 'string' && req.body.documentName.trim()
        ? req.body.documentName.trim()
        : req.file.originalname;
    const uploaderName =
      String(authUser?.userName || authUser?.username || '').trim() || uploader.user_name;

    const [result] = await pool.query(
      `INSERT INTO lead_documents (
        lead_id,
        phone,
        document_type_id,
        document_type_name,
        document_name,
        document_path,
        uploaded_by_user_id,
        uploaded_by_user_name
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        lead.lead_id,
        lead.phone || null,
        docType.document_type_id,
        docType.document_type_name,
        documentName,
        documentPath,
        uploader.user_id,
        uploaderName,
      ]
    );

    const [createdRows] = await pool.query(
      `SELECT lead_document_id,
              lead_id,
              phone,
              document_type_id,
              document_type_name,
              document_name,
              document_path,
              uploaded_by_user_id,
              uploaded_by_user_name,
              uploaded_at
       FROM lead_documents
       WHERE lead_document_id = ?
       LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Document uploaded successfully.',
      data: mapLeadDocumentRow(createdRows[0]),
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }
    console.error('Error uploading lead document:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to upload document.' });
  }
}

async function downloadLeadDocument(req, res) {
  const leadId = parsePositiveInt(req.params.leadId);
  const documentId = parsePositiveInt(req.params.documentId);
  if (!leadId || !documentId) {
    return res.status(400).json({ success: false, message: 'Invalid lead or document ID.' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT lead_document_id, document_name, document_path
       FROM lead_documents
       WHERE lead_id = ? AND lead_document_id = ?
       LIMIT 1`,
      [leadId, documentId]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    const doc = rows[0];
    const relative = String(doc.document_path || '').replace(/^\/+uploads\/?/i, '');
    const fullPath = path.join(UPLOAD_DIR, relative);
    if (!fullPath.startsWith(UPLOAD_DIR) || !fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'Document file not found on server.' });
    }

    return res.download(fullPath, doc.document_name || path.basename(fullPath));
  } catch (error) {
    console.error('Error downloading lead document:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to download document.' });
  }
}

async function deleteLeadDocument(req, res) {
  const leadId = parsePositiveInt(req.params.leadId);
  const documentId = parsePositiveInt(req.params.documentId);
  if (!leadId || !documentId) {
    return res.status(400).json({ success: false, message: 'Invalid lead or document ID.' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT lead_document_id, document_path
       FROM lead_documents
       WHERE lead_id = ? AND lead_document_id = ?
       LIMIT 1`,
      [leadId, documentId]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    const existing = rows[0];
    const [result] = await pool.query(
      'DELETE FROM lead_documents WHERE lead_id = ? AND lead_document_id = ?',
      [leadId, documentId]
    );

    if ((result?.affectedRows || 0) > 0 && existing.document_path) {
      const relative = String(existing.document_path).replace(/^\/+uploads\/?/i, '');
      const fullPath = path.join(UPLOAD_DIR, relative);
      if (fullPath.startsWith(UPLOAD_DIR) && fs.existsSync(fullPath)) {
        fs.unlink(fullPath, () => {});
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Document deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting lead document:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete document.' });
  }
}

module.exports = {
  listLeadDocuments,
  uploadLeadDocument,
  downloadLeadDocument,
  deleteLeadDocument,
};
