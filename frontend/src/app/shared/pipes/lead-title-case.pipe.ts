import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'leadTitleCase',
  standalone: true,
})
export class LeadTitleCasePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '—';
    return value
      .trim()
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }
}
