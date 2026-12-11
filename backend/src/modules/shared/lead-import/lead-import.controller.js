const XLSX = require('xlsx');
const { importLeadsAndFollowups } = require('./lead-import.service');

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

function normalizeExcelRow(raw = {}, index = 0) {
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
    _rowNumber: index + 2,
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
      rows = rawRows.map((r, i) => normalizeExcelRow(r, i)).filter((r) => r.lead_name);
    } else if (Array.isArray(req.body?.rows)) {
      rows = req.body.rows.map((r, i) => normalizeExcelRow(r, i)).filter((r) => r.lead_name);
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
  importLeads,
};
