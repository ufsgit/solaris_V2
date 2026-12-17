import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'formatPhone',
  standalone: true,
})
export class FormatPhonePipe implements PipeTransform {
  transform(phone: string | null | undefined, countryCode?: string | null): string {
    const raw = (phone || '').trim();
    if (!raw) return '—';

    const digits = raw.replace(/\D/g, '');
    if (!digits) return raw;

    const cc = (countryCode || '').replace(/\D/g, '');

    // If 10 digits, prefix with countryCode (default +91) and format as +CC XXXXX XXXXX
    if (digits.length === 10) {
      const code = cc || '91';
      return `+${code} ${digits.slice(0, 5)} ${digits.slice(5)}`;
    }

    // If 12 digits starting with 91
    if (digits.length === 12 && digits.startsWith('91')) {
      return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
    }

    // If countryCode is provided and digits start with it
    if (cc && digits.startsWith(cc) && digits.length > cc.length) {
      const local = digits.slice(cc.length);
      if (local.length === 10) {
        return `+${cc} ${local.slice(0, 5)} ${local.slice(5)}`;
      }
      return `+${cc} ${local}`;
    }

    return raw.startsWith('+') ? raw : `+${digits}`;
  }
}
