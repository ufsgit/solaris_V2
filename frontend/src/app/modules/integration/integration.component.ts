import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  FacebookIntegrationConfig,
  IntegrationChannel,
  IntegrationFilter,
  IntegrationRoutingLookups,
  WhatsAppIntegrationConfig,
} from '../../models/integration.model';
import { AlertService } from '../../services/alert.service';
import { IntegrationService } from '../../services/integration.service';
import { FacebookConfigModalComponent } from './components/facebook-config-modal/facebook-config-modal.component';
import {
  IntegrationCardComponent,
  IntegrationMetaRow,
} from './components/integration-card/integration-card.component';
import { WhatsAppConfigModalComponent } from './components/whatsapp-config-modal/whatsapp-config-modal.component';

@Component({
  selector: 'app-integration',
  standalone: true,
  imports: [
    CommonModule,
    AppNavbarComponent,
    IntegrationCardComponent,
    FacebookConfigModalComponent,
    WhatsAppConfigModalComponent,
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
    departments: [],
    enquiryFors: [],
    statuses: [],
  });

  readonly connectedCount = computed(() => {
    const s = this.state();
    return (
      (s.facebook.summary.status === 'connected' ? 1 : 0) +
      (s.whatsapp.summary.status === 'connected' ? 1 : 0)
    );
  });

  readonly showFacebook = computed(() => {
    const filter = this.activeFilter();
    const status = this.state().facebook.summary.status;
    if (filter === 'connected') return status === 'connected';
    if (filter === 'disconnected') return status !== 'connected';
    return true;
  });

  readonly showWhatsApp = computed(() => {
    const filter = this.activeFilter();
    const status = this.state().whatsapp.summary.status;
    if (filter === 'connected') return status === 'connected';
    if (filter === 'disconnected') return status !== 'connected';
    return true;
  });

  readonly facebookMetaRows = computed<IntegrationMetaRow[]>(() => {
    const fb = this.state().facebook;
    const enabledForms = fb.config.leadForms.filter((f) => f.enabled).length;
    return [
      { label: 'Connected Page', value: fb.config.pageName || 'Not linked' },
      { label: 'Active Forms', value: `${enabledForms} form(s)` },
      { label: 'Last Synced', value: fb.summary.lastSyncedAt || 'Never' },
      {
        label: 'Auto-Sync',
        value: fb.config.autoSyncLeads ? 'Enabled' : 'Manual',
      },
    ];
  });

  readonly whatsappMetaRows = computed<IntegrationMetaRow[]>(() => {
    const wa = this.state().whatsapp;
    const activeTriggers = wa.config.templateTriggers.filter((t) => t.enabled).length;
    return [
      {
        label: 'Business Number',
        value: wa.config.displayPhoneNumber || wa.config.phoneNumberId || 'Not linked',
      },
      {
        label: 'Webhook Status',
        value: wa.config.webhookVerified ? 'Verified' : 'Pending setup',
      },
      { label: 'Active Templates', value: `${activeTriggers} trigger(s)` },
      { label: 'Last Synced', value: wa.summary.lastSyncedAt || 'Never' },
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
    this.integrationService.saveFacebookConfig(config);
    this.activeModal.set(null);
    void this.alertService.success('Facebook Lead Ads configuration saved.');
  }

  saveWhatsApp(config: WhatsAppIntegrationConfig): void {
    this.integrationService.saveWhatsAppConfig(config);
    this.activeModal.set(null);
    void this.alertService.success('WhatsApp Business configuration saved.');
  }

  toggleChannel(channel: IntegrationChannel): void {
    this.integrationService.toggleChannelActive(channel);
    const entry = this.state()[channel].summary;
    void this.alertService.success(
      `${entry.name} is now ${entry.isActive ? 'Active' : 'Paused'}.`
    );
  }

  testChannel(channel: IntegrationChannel): void {
    const result = this.integrationService.testConnection(channel);
    if (result.ok) {
      void this.alertService.success(result.message);
    } else {
      void this.alertService.warning(result.message);
    }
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
    this.integrationService.disconnectChannel(channel);
    this.pendingDisconnect.set(null);
    void this.alertService.success(`${name} disconnected.`);
  }
}
