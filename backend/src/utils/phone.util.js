const CALLING_CODES = [
  '971', '966', '974', '968', '965', '973', '977', '975', '880', '852', '853', '886',
  '353', '351', '358', '380', '420', '421',
  '91', '92', '93', '94', '95', '98',
  '86', '84', '82', '81',
  '66', '65', '64', '63', '62', '61', '60',
  '55', '54', '52', '49', '48', '47', '46', '45', '44', '43', '41', '39', '34', '33', '31', '30',
  '27', '20',
  '7', '1',
];

/**
 * Splits a raw phone string (e.g. "+911234567890" or "918592891234") into
 * { countryCode: "+91", phone: "1234567890" } capped to leads column limits.
 */
function splitPhoneNumber(rawPhone) {
  if (rawPhone === null || rawPhone === undefined) {
    return { countryCode: null, phone: null };
  }

  const raw = String(rawPhone).trim();
  if (!raw) {
    return { countryCode: null, phone: null };
  }

  // Keep non-phone placeholders (e.g. Meta dummy test text) safely capped
  if (!/^[\d+\s()-]+$/.test(raw)) {
    return { countryCode: null, phone: raw.slice(0, 20) };
  }

  let compact = raw.replace(/[\s()-]/g, '');
  if (compact.startsWith('00')) {
    compact = `+${compact.slice(2)}`;
  }

  if (compact.startsWith('+')) {
    const digits = compact.slice(1).replace(/\D/g, '');
    for (const code of CALLING_CODES) {
      if (digits.startsWith(code) && digits.length - code.length >= 6) {
        return {
          countryCode: `+${code}`.slice(0, 10),
          phone: digits.slice(code.length).slice(0, 20),
        };
      }
    }
    return { countryCode: null, phone: compact.slice(0, 20) };
  }

  const digitsOnly = compact.replace(/\D/g, '');
  if (digitsOnly.length >= 11) {
    for (const code of CALLING_CODES) {
      const restLen = digitsOnly.length - code.length;
      if (digitsOnly.startsWith(code) && restLen >= 7 && restLen <= 10) {
        return {
          countryCode: `+${code}`.slice(0, 10),
          phone: digitsOnly.slice(code.length).slice(0, 20),
        };
      }
    }
  }

  return { countryCode: null, phone: digitsOnly.slice(0, 20) || compact.slice(0, 20) };
}

module.exports = {
  splitPhoneNumber,
};
