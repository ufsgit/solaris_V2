import { Component } from '@angular/core';
import { FollowupReportComponent } from '../followup-report/followup-report.component';

@Component({
  selector: 'app-pending-report',
  standalone: true,
  imports: [FollowupReportComponent],
  template: `
    <app-followup-report
      reportType="pending"
      pageTitle="Pending Follow-ups"
      activeNavId="reports-pending"
      emptyHeading="No pending follow-ups"
      emptyMessage="All past-due follow-ups are completed or none match your current search."
      [showPrintButton]="true"
    />
  `,
})
export class PendingReportComponent {}
