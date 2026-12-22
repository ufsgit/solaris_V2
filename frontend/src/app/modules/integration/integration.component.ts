import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  FacebookIntegrationConfig,
  IntegrationChannel,
  IntegrationFilter,
  IntegrationRoutingLookups,
} from '../../models/integration.model';
import { AlertService } from '../../services/alert.service';
import { IntegrationService } from '../../services/integration.service';
import { FacebookConfigModalComponent } from './components/facebook-config-modal/facebook-config-modal.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import {
  IntegrationCardComponent,
  IntegrationMetaRow,
} from './components/integration-card/integration-card.component';

@Component({
  selector: 'app-integration',
  standalone: true,
  imports: [
    CommonModule,
    AppNavbarComponent,
    IntegrationCardComponent,
    FacebookConfigModalComponent,
    ActionButtonComponent,
  ],
  templateUrl: './integration.component.html',
  styleUrl: './integration.component.scss',
})
export class IntegrationComponent implements OnInit {
  private readonly integrationService = inject(IntegrationService);
  private readonly alertService = inject(AlertService);

  readonly state = this.integrationService.state;
  readonly activeFilter = signal<IntegrationFilter>('all');
  readonly activeModal = signal<IntegrationChannel | null>(null);
  readonly pendingDisconnect = signal<IntegrationChannel | null>(null);
  readonly lookups = signal<IntegrationRoutingLookups>({
    campaigns: [],
    departments: [],
    enquiryFors: [],
    statuses: [],
  });

  readonly connectedCount = computed(() =>
    this.state().facebook.summary.status === 'connected' ? 1 : 0
  );

  readonly showFacebook = computed(() => {
    const filter = this.activeFilter();
    const status = this.state().facebook.summary.status;
    if (filter === 'connected') return status === 'connected';
    if (filter === 'disconnected') return status !== 'connected';
    return true;
  });

  readonly facebookMetaRows = computed<IntegrationMetaRow[]>(() => {
    const fb = this.state().facebook;
    const enabledForms = fb.config.leadForms.filter((f) => f.enabled).length;
    return [
      { label: 'Connected Page', value: fb.config.pageName || 'Not linked' },
      { label: 'Campaign', value: fb.config.campaignName || 'Not linked' },
      { label: 'Active Forms', value: `${enabledForms} form(s)` },
      { label: 'Last Synced', value: fb.summary.lastSyncedAt || 'Never' },
      {
        label: 'Auto-Sync',
        value: fb.config.autoSyncLeads ? 'Enabled' : 'Manual',
      },
    ];
  });

  ngOnInit(): void {
    this.integrationService.reloadFromStorage();
    this.integrationService.loadRoutingLookups().subscribe((data) => {
      this.lookups.set(data);
    });
  }

  openModal(channel: IntegrationChannel): void {
    this.activeModal.set(channel);
  }

  closeModal(): void {
    this.activeModal.set(null);
  }

  saveFacebook(config: FacebookIntegrationConfig): void {
    this.integrationService.saveFacebookConfig(config).subscribe({
      next: () => {
        this.activeModal.set(null);
        void this.alertService.success('Facebook Lead Ads configuration saved.');
      },
    });
  }

  toggleChannel(channel: IntegrationChannel): void {
    if (this.state()[channel].summary.status !== 'connected') {
      return;
    }
    this.integrationService.toggleChannelActive(channel).subscribe({
      next: (nextState) => {
        const entry = nextState[channel].summary;
        void this.alertService.success(
          `${entry.name} is now ${entry.isActive ? 'Active' : 'Paused'}.`
        );
      },
    });
  }

  testChannel(channel: IntegrationChannel): void {
    this.integrationService.testConnection(channel).subscribe({
      next: (result) => {
        if (result.ok) {
          void this.alertService.success(result.message);
        } else {
          void this.alertService.warning(result.message);
        }
      },
    });
  }

  requestDisconnect(channel: IntegrationChannel): void {
    this.pendingDisconnect.set(channel);
  }

  cancelDisconnect(): void {
    this.pendingDisconnect.set(null);
  }

  confirmDisconnect(): void {
    const channel = this.pendingDisconnect();
    if (!channel) return;
    const name = this.state()[channel].summary.name;
    this.integrationService.disconnectChannel(channel).subscribe({
      next: () => {
        this.pendingDisconnect.set(null);
        void this.alertService.success(`${name} disconnected.`);
      },
    });
  }
}
