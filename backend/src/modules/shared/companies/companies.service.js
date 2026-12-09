const { pool } = require('../../../../db');

function mapCompanySummary(row) {
  return {
    companyId: row.company_id,
    companyName: row.company_name,
    companyCode: row.company_code,
    legalName: row.legal_name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    gstNumber: row.gst_number,
    logo: row.logo,
    isActive: Boolean(row.is_active),
    currencyCode: row.currency_code || 'INR',
    currencySymbol: row.currency_symbol || '₹',
    timezone: row.timezone || 'Asia/Kolkata',
    gstEnabled: Boolean(row.gst_enabled),
    gstType: row.gst_type || 'Regular',
    currentFyName: row.current_fy_name || null,
    fyCount: Number(row.fy_count) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSettings(row, companyId) {
  if (!row) {
    return {
      companyId,
      currencyCode: 'INR',
      currencySymbol: '₹',
      timezone: 'Asia/Kolkata',
      dateFormat: 'DD/MM/YYYY',
      decimalPlaces: 2,
      invoicePrefix: 'INV-',
      leadPrefix: 'LD-',
      defaultCountryCode: '+91',
      autoAssignLeads: false,
      enableFollowupReminders: true,
    };
  }
  return {
    settingId: row.setting_id,
    companyId: row.company_id,
    currencyCode: row.currency_code,
    currencySymbol: row.currency_symbol,
    timezone: row.timezone,
    dateFormat: row.date_format,
    decimalPlaces: Number(row.decimal_places),
    invoicePrefix: row.invoice_prefix,
    leadPrefix: row.lead_prefix,
    defaultCountryCode: row.default_country_code,
    autoAssignLeads: Boolean(row.auto_assign_leads),
    enableFollowupReminders: Boolean(row.enable_followup_reminders),
    updatedAt: row.updated_at,
  };
}

function mapGst(row, companyId, fallbackGstin = null) {
  if (!row) {
    return {
      companyId,
      gstEnabled: Boolean(fallbackGstin),
      gstin: fallbackGstin || '',
      gstType: 'Regular',
      stateName: '',
      stateCode: '',
      defaultCgstRate: 9,
      defaultSgstRate: 9,
      defaultIgstRate: 18,
      hsnSacDefault: '',
      reverseChargeApplicable: false,
      eInvoiceEnabled: false,
    };
  }
  return {
    gstConfigId: row.gst_config_id,
    companyId: row.company_id,
    gstEnabled: Boolean(row.gst_enabled),
    gstin: row.gstin || '',
    gstType: row.gst_type || 'Regular',
    stateName: row.state_name || '',
    stateCode: row.state_code || '',
    defaultCgstRate: Number(row.default_cgst_rate) || 0,
    defaultSgstRate: Number(row.default_sgst_rate) || 0,
    defaultIgstRate: Number(row.default_igst_rate) || 0,
    hsnSacDefault: row.hsn_sac_default || '',
    reverseChargeApplicable: Boolean(row.reverse_charge_applicable),
    eInvoiceEnabled: Boolean(row.e_invoice_enabled),
    updatedAt: row.updated_at,
  };
}

function mapFinancialYear(row) {
  return {
    fyId: row.fy_id,
    companyId: row.company_id,
    fyName: row.fy_name,
    fyCode: row.fy_code || '',
    startDate: row.start_date ? String(row.start_date).slice(0, 10) : '',
    endDate: row.end_date ? String(row.end_date).slice(0, 10) : '',
    isCurrent: Boolean(row.is_current),
    isLocked: Boolean(row.is_locked),
    isActive: Boolean(row.is_active),
  };
}

async function listCompanies({ search = '', status = 'all' } = {}) {
  const [results] = await pool.query('CALL company_sp_get(0, ?, ?)', [
    search.trim(),
    status,
  ]);
  const rows = results[0] || [];
  return rows.map(mapCompanySummary);
}

async function listCompaniesPaginated({ search = '', status = 'all', page = 1, limit = 10 } = {}) {
  const all = await listCompanies({ search, status });
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const offset = (safePage - 1) * limit;
  const data = all.slice(offset, offset + limit);

  const stats = {
    totalCount: total,
    activeCount: all.filter((c) => c.isActive).length,
    gstCount: all.filter((c) => c.gstEnabled || Boolean(c.gstNumber)).length,
    fyTotalCount: all.reduce((acc, c) => acc + c.fyCount, 0),
  };

  return {
    data,
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
    stats,
  };
}

async function getCompanyById(companyId) {
  const [results] = await pool.query('CALL company_sp_get(?, NULL, NULL)', [companyId]);
  const companyRows = results[0] || [];
  if (companyRows.length === 0) return null;

  const c = companyRows[0];
  const settingsRow = (results[1] || [])[0] || null;
  const gstRow = (results[2] || [])[0] || null;
  const fyRows = results[3] || [];

  return {
    company: {
      companyId: c.company_id,
      companyName: c.company_name,
      companyCode: c.company_code,
      legalName: c.legal_name || '',
      email: c.email || '',
      phone: c.phone || '',
      address: c.address || '',
      gstNumber: c.gst_number || '',
      logo: c.logo || '',
      isActive: Boolean(c.is_active),
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    },
    settings: mapSettings(settingsRow, c.company_id),
    gst: mapGst(gstRow, c.company_id, c.gst_number),
    financialYears: fyRows.map(mapFinancialYear),
  };
}

async function upsertCompany(companyId, payload) {
  const action = companyId && companyId > 0 ? 'UPDATE' : 'INSERT';
  const [results] = await pool.query(
    'CALL company_sp_insertdelete(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      action,
      companyId || 0,
      payload.companyName,
      payload.companyCode,
      payload.legalName || null,
      payload.email || null,
      payload.phone || null,
      payload.address || null,
      payload.gstNumber || null,
      payload.logo || null,
      payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0,
    ]
  );
  const insertedId = results[0]?.[0]?.company_id || companyId;
  return getCompanyById(insertedId);
}

async function deleteCompany(companyId) {
  const [results] = await pool.query(
    'CALL company_sp_insertdelete(?, ?, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL)',
    ['DELETE', companyId]
  );
  return Number(results[0]?.[0]?.affected_rows || 0) > 0;
}

async function upsertCompanySettings(companyId, payload) {
  const [results] = await pool.query(
    'CALL company_sp_upsert_settings(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      companyId,
      payload.currencyCode || 'INR',
      payload.currencySymbol || '₹',
      payload.timezone || 'Asia/Kolkata',
      payload.dateFormat || 'DD/MM/YYYY',
      Number(payload.decimalPlaces ?? 2),
      payload.invoicePrefix || 'INV-',
      payload.leadPrefix || 'LD-',
      payload.defaultCountryCode || '+91',
      payload.autoAssignLeads ? 1 : 0,
      payload.enableFollowupReminders === false ? 0 : 1,
    ]
  );
  return mapSettings(results[0]?.[0], companyId);
}

async function upsertCompanyGst(companyId, payload) {
  const [results] = await pool.query(
    'CALL company_sp_upsert_gst(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      companyId,
      payload.gstEnabled ? 1 : 0,
      payload.gstin || null,
      payload.gstType || 'Regular',
      payload.stateName || null,
      payload.stateCode || null,
      Number(payload.defaultCgstRate ?? 9),
      Number(payload.defaultSgstRate ?? 9),
      Number(payload.defaultIgstRate ?? 18),
      payload.hsnSacDefault || null,
      payload.reverseChargeApplicable ? 1 : 0,
      payload.eInvoiceEnabled ? 1 : 0,
    ]
  );
  return mapGst(results[0]?.[0], companyId);
}

async function upsertFinancialYear(companyId, fyId, payload) {
  const action = fyId && fyId > 0 ? 'UPDATE' : 'INSERT';
  const [results] = await pool.query(
    'CALL company_financial_year_insertdelete(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      action,
      fyId || 0,
      companyId,
      payload.fyName,
      payload.fyCode || null,
      payload.startDate,
      payload.endDate,
      payload.isCurrent ? 1 : 0,
      payload.isLocked ? 1 : 0,
      payload.isActive === false ? 0 : 1,
    ]
  );
  const row = results[0]?.[0];
  return row ? mapFinancialYear(row) : null;
}

async function deleteFinancialYear(companyId, fyId) {
  const [results] = await pool.query(
    'CALL company_financial_year_insertdelete(?, ?, ?, NULL, NULL, NULL, NULL, NULL, NULL, NULL)',
    ['DELETE', fyId, companyId]
  );
  return Number(results[0]?.[0]?.affected_rows || 0) > 0;
}

module.exports = {
  listCompanies,
  listCompaniesPaginated,
  getCompanyById,
  upsertCompany,
  deleteCompany,
  upsertCompanySettings,
  upsertCompanyGst,
  upsertFinancialYear,
  deleteFinancialYear,
};
