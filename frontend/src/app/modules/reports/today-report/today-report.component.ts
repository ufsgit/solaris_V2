import { Component } from '@angular/core';
import { FollowupReportComponent } from '../followup-report/followup-report.component';

@Component({
  selector: 'app-today-report',
  standalone: true,
  imports: [FollowupReportComponent],
  template: `
    <app-followup-report
      reportType="today"
      pageTitle="Today's Follow-ups"
      activeNavId="reports-today"
      emptyHeading="No follow-ups due today"
      emptyMessage="There are no leads scheduled for follow-up today matching your current search."
    />
  `,
})
export class TodayReportComponent {}
