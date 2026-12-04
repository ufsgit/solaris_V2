import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IntegrationRoutingLookups,
  WhatsAppIntegrationConfig,
} from '../../../../models/integration.model';
import { AlertService } from '../../../../services/alert.service';

type WhatsAppModalTab = 'api' | 'webhook' | 'templates';

@Component({
  selector: 'app-whatsapp-config-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './whatsapp-config-modal.component.html',
  styleUrl: './whatsapp-config-modal.component.scss',
})
export class WhatsAppConfigModalComponent implements OnChanges {
  private readonly alertService = inject(AlertService);

  @Input({ required: true }) config!: WhatsAppIntegrationConfig;
  @Input({ required: true }) lookups!: IntegrationRoutingLookups;

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<WhatsAppIntegrationConfig>();

  readonly activeTab = signal<WhatsAppModalTab>('api');
  readonly showToken = signal(false);
  readonly submitted = signal(false);

  draft!: WhatsAppIntegrationConfig;
  testRecipientPhone = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['config'] && this.config) {
      this.draft = structuredClone(this.config);
      this.submitted.set(false);
      this.activeTab.set('api');
    }
  }

  async copyValue(label: string, value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      void this.alertService.success(`${label} copied to clipboard.`);
    } catch {
      void this.alertService.info(`Copy manually: ${value}`, label);
    }
  }

  verifyWebhookPreview(): void {
    this.draft.webhookVerified = true;
    void this.alertService.success(
      'Webhook verification marked ready for backend handshake.'
    );
  }

  sendTestPreview(): void {
    const phone = this.testRecipientPhone.trim();
    if (!phone) {
      void this.alertService.warning('Enter a test phone number first.');
      return;
    }
    if (!this.draft.phoneNumberId.trim() || !this.draft.accessToken.trim()) {
      void this.alertService.warning(
        'Enter Phone Number ID and Permanent Access Token before sending a test.'
      );
      return;
    }
    void this.alertService.success(
      `Test WhatsApp template preview queued for ${phone}.`
    );
  }

  onSubmit(): void {
    this.submitted.set(true);
    if (
      !this.draft.wabaId.trim() ||
      !this.draft.phoneNumberId.trim() ||
      !this.draft.accessToken.trim()
    ) {
      this.activeTab.set('api');
      return;
    }
    this.save.emit(this.draft);
  }
}
