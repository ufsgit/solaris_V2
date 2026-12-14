import { Component } from '@angular/core';
import { FollowupReportComponent } from '../followup-report/followup-report.component';

@Component({
  selector: 'app-upcoming-report',
  standalone: true,
  imports: [FollowupReportComponent],
  template: `
    <app-followup-report
      reportType="upcoming"
      pageTitle="Upcoming Follow-ups"
      activeNavId="reports-upcoming"
      emptyHeading="No upcoming follow-ups"
      emptyMessage="There are no leads with upcoming follow-up dates matching your current search."
    />
  `,
})
export class UpcomingReportComponent {}
