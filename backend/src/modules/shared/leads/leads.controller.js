const XLSX = require('xlsx');
const {
  getLeads,
  getCalendarLeads,
  getLeadById,
  getLeadOptions,
  getCustomFieldsByEnquiries,
  createLead,
  updateLead,
  deleteLead,
  importLeadsAndFollowups,
} = require('./leads.service');

function parseOptionalPositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : undefined;
}

function sanitizeLeadPayload(body = {}) {
  const rawPhone =
    typeof body.phone === 'string'
      ? body.phone
      : typeof body.phoneNumber === 'string'
      ? body.phoneNumber
      : '';
  const rawPriority =
    typeof body.priorityName === 'string'
      ? body.priorityName
      : typeof body.priority === 'string'
      ? body.priority
      : '';
  const rawAssignedTo =
    typeof body.assignedToName === 'string'
      ? body.assignedToName
      : typeof body.assignedTo === 'string'
      ? body.assignedTo
      : '';
  const rawEnquiryFor =
    typeof body.enquiryForName === 'string'
      ? body.enquiryForName
      : typeof body.enquiryFor === 'string'
      ? body.enquiryFor
      : '';

  return {
    leadName: typeof body.leadName === 'string' ? body.leadName.trim() : '',
    countryCode: typeof body.countryCode === 'string' ? body.countryCode.trim() : '',
    phone: rawPhone.trim(),
    email: typeof body.email === 'string' ? body.email.trim() : '',
    sourceId: parseOptionalPositiveInt(body.sourceId),
    sourceName: typeof body.sourceName === 'string' ? body.sourceName.trim() : '',
    address: typeof body.address === 'string' ? body.address.trim() : '',
    assignedTo: parseOptionalPositiveInt(body.assignedToId ?? body.assignedTo),
    assignedToName: rawAssignedTo.trim(),
    userList: typeof body.userList === 'string' ? body.userList.trim() : '',
    companyId: parseOptionalPositiveInt(body.companyId),
    companyName: typeof body.companyName === 'string' ? body.companyName.trim() : '',
    branchId: parseOptionalPositiveInt(body.branchId),
    branchName: typeof body.branchName === 'string' ? body.branchName.trim() : '',
    departmentId: parseOptionalPositiveInt(body.departmentId),
    departmentName: typeof body.departmentName === 'string' ? body.departmentName.trim() : '',
    enquiryForId: parseOptionalPositiveInt(body.enquiryForId),
    enquiryForName: rawEnquiryFor.trim(),
    enquiryForItems: Array.isArray(body.enquiryForItems) ? body.enquiryForItems : undefined,
    statusName: typeof body.statusName === 'string' ? body.statusName.trim() : '',
    statusTypeName: typeof body.statusTypeName === 'string' ? body.statusTypeName.trim() : '',
    priorityId: parseOptionalPositiveInt(body.priorityId),
    priorityName: rawPriority.trim(),
    followUpDate: typeof body.followUpDate === 'string' ? body.followUpDate.trim() : '',
    remarks: typeof body.remarks === 'string' ? body.remarks.trim() : '',
    lossReason: typeof body.lossReason === 'string' ? body.lossReason.trim() : '',
    customFields:
      body.customFields && typeof body.customFields === 'object' && !Array.isArray(body.customFields)
        ? body.customFields
        : undefined,
    isFollow: typeof body.isFollow === 'boolean' ? body.isFollow : undefined,
    createdByUserId: parseOptionalPositiveInt(body.createdByUserId),
    createdByUserName:
      typeof body.createdByUserName === 'string' ? body.createdByUserName.trim() : '',
  };
}

function parseLeadId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Reusable GET / handler (used by Web and Mobile lead list routes).
 */
async function listLeads(req, res) {
  try {
    const page = Math.max(1, Number(req.query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query?.limit) || 10));
    const search = typeof req.query?.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query?.status === 'string' ? req.query.status.trim() : '';
    const priority = typeof req.query?.priority === 'string' ? req.query.priority.trim() : '';

    const { items, pagination } = await getLeads({
      page,
      limit,
      search,
      status,
      priority,
    });

    return res.status(200).json({
      success: true,
      message: 'Leads loaded successfully.',
      data: items,
      pagination,
    });
  } catch (error) {
    console.error('Error fetching leads:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load leads.',
    });
  }
}

async function listCalendarLeads(req, res) {
  try {
    const year = parseOptionalPositiveInt(req.query?.year);
    const month = parseOptionalPositiveInt(req.query?.month);
    const search = typeof req.query?.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query?.status === 'string' ? req.query.status.trim() : '';
    const priority = typeof req.query?.priority === 'string' ? req.query.priority.trim() : '';

    const items = await getCalendarLeads({
      year,
      month,
      search,
      status,
      priority,
    });

    return res.status(200).json({
      success: true,
      message: 'Calendar leads loaded successfully.',
      data: items,
    });
  } catch (error) {
    console.error('Error fetching calendar leads:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load calendar leads.',
    });
  }
}

/**
 * GET /api/shared/leads/options
 */
async function listLeadOptions(req, res) {
  try {
    const data = await getLeadOptions();
    return res.status(200).json({
      success: true,
      message: 'Lead options loaded successfully.',
      data,
    });
  } catch (error) {
    console.error('Error fetching lead options:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load lead options.',
    });
  }
}

/**
 * GET /api/shared/leads/:id
 */
async function getLead(req, res) {
  try {
    const leadId = parseLeadId(req.params.id);
    if (!leadId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead ID.',
      });
    }

    const data = await getLeadById(leadId);
    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Lead loaded successfully.',
      data,
    });
  } catch (error) {
    console.error('Error fetching lead:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load lead.',
    });
  }
}

function validateRequiredLeadFields(payload) {
  if (!payload.leadName) return 'Lead name is required.';
  if (!payload.phone) return 'Phone number is required.';
  return null;
}

/**
 * POST /api/shared/leads
 */
async function addLead(req, res) {
  try {
    const payload = sanitizeLeadPayload(req.body);
    const validationError = validateRequiredLeadFields(payload);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const data = await createLead({
      ...payload,
      createdByUserId: payload.createdByUserId || req.user?.userId || req.user?.id,
      createdByUserName:
        payload.createdByUserName || req.user?.userName || req.user?.username || '',
    });
    return res.status(201).json({
      success: true,
      message: 'Lead saved successfully.',
      data,
    });
  } catch (error) {
    console.error('Error creating lead:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to save lead.',
    });
  }
}

/**
 * PUT /api/shared/leads/:id
 */
async function editLead(req, res) {
  try {
    const leadId = parseLeadId(req.params.id);
    if (!leadId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead ID.',
      });
    }

    const payload = sanitizeLeadPayload(req.body);
    const validationError = validateRequiredLeadFields(payload);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const data = await updateLead(leadId, payload);
    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Lead updated successfully.',
      data,
    });
  } catch (error) {
    console.error('Error updating lead:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update lead.',
    });
  }
}

/**
 * DELETE /api/shared/leads/:id
 */
async function removeLead(req, res) {
  try {
    const leadId = parseLeadId(req.params.id);
    if (!leadId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead ID.',
      });
    }

    const deletedById =
      parseOptionalPositiveInt(req.body?.deletedById ?? req.query?.deletedById) ||
      req.user?.userId ||
      req.user?.id ||
      null;
    const deletedByName =
      typeof (req.body?.deletedByName ?? req.query?.deletedByName) === 'string'
        ? (req.body?.deletedByName ?? req.query?.deletedByName).trim()
        : req.user?.userName || req.user?.username || '';

    const deleted = await deleteLead(leadId, { deletedById, deletedByName });
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Lead deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting lead:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete lead.',
    });
  }
}

async function listCustomFieldsByEnquiries(req, res) {
  try {
    const raw = typeof req.query?.efIds === 'string' ? req.query.efIds : '';
    const efIds = raw
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);

    const isCreate = req.query?.isCreate === '1' || req.query?.isCreate === 'true';

    const data = await getCustomFieldsByEnquiries(efIds, isCreate);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error fetching custom fields by enquiries:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load custom fields.' });
  }
}

function formatDateOnly(val) {
  if (!val) return null;
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${val.getFullYear()}-${pad(val.getMonth() + 1)}-${pad(val.getDate())}`;
  }
  const str = String(val).trim();
  if (!str) return null;
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
  return isoMatch ? isoMatch[1] : str;
}

function formatDateTime(val) {
  if (!val) return null;
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${val.getFullYear()}-${pad(val.getMonth() + 1)}-${pad(val.getDate())} ${pad(val.getHours())}:${pad(val.getMinutes())}:${pad(val.getSeconds())}`;
  }
  const str = String(val).trim();
  if (!str) return null;
  return str.replace('T', ' ').replace(/\.\d{3}Z?$/, '');
}

function formatTimeOnly(val) {
  if (val === null || val === undefined || val === '') return null;
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(val.getHours())}:${pad(val.getMinutes())}:${pad(val.getSeconds())}`;
  }
  const num = Number(val);
  if (!Number.isNaN(num) && num >= 0 && num < 1) {
    const totalSeconds = Math.round(num * 86400);
    const pad = (n) => String(n).padStart(2, '0');
    const hrs = Math.floor(totalSeconds / 3600) % 24;
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  const str = String(val).trim();
  if (!str) return null;
  const fullMatch = str.match(/(\d{1,2}):(\d{2}):(\d{2})/);
  if (fullMatch) {
    return `${fullMatch[1].padStart(2, '0')}:${fullMatch[2]}:${fullMatch[3]}`;
  }
  const shortMatch = str.match(/(\d{1,2}):(\d{2})/);
  if (shortMatch) {
    return `${shortMatch[1].padStart(2, '0')}:${shortMatch[2]}:00`;
  }
  return null;
}

function normalizeExcelRow(raw = {}) {
  const getRaw = (...keys) => {
    for (const k of keys) {
      const foundKey = Object.keys(raw).find(
        (rk) => rk.trim().toLowerCase().replace(/[\s-]+/g, '_') === k
      );
      if (foundKey !== undefined && raw[foundKey] !== null && raw[foundKey] !== undefined) {
        if (raw[foundKey] instanceof Date) return raw[foundKey];
        const val = String(raw[foundKey]).trim();
        if (val !== '') return val;
      }
    }
    return null;
  };

  const get = (...keys) => {
    const val = getRaw(...keys);
    return val instanceof Date ? formatDateOnly(val) : val;
  };

  return {
    lead_name: get('lead_name', 'name', 'customer_name', 'full_name'),
    country_code: get('country_code', 'code'),
    phone: get('phone', 'phone_number', 'mobile', 'contact'),
    email: get('email', 'email_address'),
    source_name: get('source_name', 'source', 'lead_source'),
    address: get('address', 'location'),
    assigned_to_name: get('assigned_to_name', 'assigned_to', 'assignee'),
    branch_name: get('branch_name', 'branch'),
    department_name: get('department_name', 'department'),
    status_name: get('status_name', 'status'),
    status_type_name: get('status_type_name', 'status_type'),
    priority_name: get('priority_name', 'priority'),
    follow_up_date: formatDateOnly(getRaw('follow_up_date')) || '',
    next_follow_up_date: formatDateTime(getRaw('next_follow_up_date', 'followup_date')) || '',
    follow_up_time: formatTimeOnly(getRaw('follow_up_time', 'followup_time')) || '',
    remarks: get('remarks', 'notes', 'comment'),
  };
}

async function importLeads(req, res) {
  try {
    let rows = [];
    if (req.file && req.file.buffer) {
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        return res.status(400).json({ success: false, message: 'Excel file has no sheets.' });
      }
      const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { defval: '' });
      rows = rawRows.map(normalizeExcelRow).filter((r) => r.lead_name);
    } else if (Array.isArray(req.body?.rows)) {
      rows = req.body.rows.map(normalizeExcelRow).filter((r) => r.lead_name);
    } else {
      return res.status(400).json({ success: false, message: 'Please upload an Excel/CSV file.' });
    }

    if (rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid rows found. Ensure "lead_name" column is present and non-empty.',
      });
    }

    const summary = await importLeadsAndFollowups(rows, req.user || {});
    return res.status(200).json({
      success: true,
      message: `Imported ${summary.inserted_leads} leads and ${summary.inserted_followups} follow-ups.`,
      data: summary,
    });
  } catch (error) {
    console.error('Error importing leads:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to import leads.',
    });
  }
}

module.exports = {
  listLeads,
  listCalendarLeads,
  listLeadOptions,
  listCustomFieldsByEnquiries,
  getLead,
  addLead,
  editLead,
  removeLead,
  importLeads,
};
