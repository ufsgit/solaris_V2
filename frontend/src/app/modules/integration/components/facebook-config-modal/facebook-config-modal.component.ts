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
  FacebookIntegrationConfig,
  IntegrationRoutingLookups,
} from '../../../../models/integration.model';
import { AlertService } from '../../../../services/alert.service';
import { IntegrationService } from '../../../../services/integration.service';
import { ActionButtonComponent } from '../../../../shared/components/action-button/action-button.component';

type FacebookModalTab = 'connection' | 'forms' | 'mapping';

const STANDARD_LEAD_FIELDS = new Set([
  'lead_name',
  'country_code',
  'phone',
  'email',
  'source_name',
  'address',
  'priority_name',
]);

@Component({
  selector: 'app-facebook-config-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent],
  templateUrl: './facebook-config-modal.component.html',
  styleUrl: './facebook-config-modal.component.scss',
})
export class FacebookConfigModalComponent implements OnChanges {
  private readonly alertService = inject(AlertService);
  private readonly integrationService = inject(IntegrationService);

  @Input({ required: true }) config!: FacebookIntegrationConfig;
  @Input({ required: true }) lookups!: IntegrationRoutingLookups;

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<FacebookIntegrationConfig>();

  readonly activeTab = signal<FacebookModalTab>('connection');
  readonly showToken = signal(false);
  readonly submitted = signal(false);
  readonly campaignCustomFields = signal<Array<{ value: string; label: string }>>([]);

  draft!: FacebookIntegrationConfig;
  newFormName = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['config'] && this.config) {
      this.draft = structuredClone(this.config);
      this.submitted.set(false);
      this.activeTab.set('connection');
      this.fetchCampaignCustomFields(this.draft.campaignId, false);
    }
  }

  addLeadForm(): void {
    const name = this.newFormName.trim();
    if (!name) return;
    this.draft.leadForms = [
      ...this.draft.leadForms,
      {
        id: `fb_form_${Date.now()}`,
        name,
        enabled: true,
        leadsCount: 0,
      },
    ];
    this.newFormName = '';
  }

  removeLeadForm(id: string): void {
    this.draft.leadForms = this.draft.leadForms.filter((f) => f.id !== id);
  }

  addFieldMapping(): void {
    this.draft.fieldMappings = [
      ...this.draft.fieldMappings,
      {
        id: `map_${Date.now()}`,
        sourceField: '',
        targetField: 'notes',
      },
    ];
  }

  removeFieldMapping(id: string): void {
    this.draft.fieldMappings = this.draft.fieldMappings.filter((m) => m.id !== id);
  }

  async copyValue(label: string, value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      void this.alertService.success(`${label} copied to clipboard.`);
    } catch {
      void this.alertService.info(`Copy manually: ${value}`, label);
    }
  }

  onCampaignChange(campaignId: number | null): void {
    this.draft.campaignId = campaignId;
    const match = this.lookups.campaigns.find((c) => c.id === campaignId);
    this.draft.campaignName = match?.name || '';
    this.fetchCampaignCustomFields(campaignId, true);
  }

  private fetchCampaignCustomFields(campaignId: number | null, autoAppendRows: boolean): void {
    if (!campaignId) {
      this.campaignCustomFields.set([]);
      return;
    }
    this.integrationService.loadCampaignCustomFields(campaignId).subscribe((items) => {
      const customOpts = items
        .filter((item) => item.fieldName && !STANDARD_LEAD_FIELDS.has(item.fieldName))
        .map((item) => ({
          value: item.fieldName,
          label: item.sectionName
            ? `${item.fieldName} (${item.sectionName})`
            : item.fieldName,
        }));
      this.campaignCustomFields.set(customOpts);

      if (autoAppendRows && customOpts.length > 0) {
        const existingTargets = new Set(this.draft.fieldMappings.map((m) => m.targetField));
        const additions = customOpts
          .filter((cf) => !existingTargets.has(cf.value))
          .map((cf, idx) => ({
            id: `map_cf_${Date.now()}_${idx}`,
            sourceField: cf.value.replace(/_/g, ' '),
            targetField: cf.value,
          }));
        if (additions.length > 0) {
          this.draft.fieldMappings = [...this.draft.fieldMappings, ...additions];
        }
      }
    });
  }

  onSubmit(): void {
    this.submitted.set(true);
    if (
      !this.draft.appId.trim() ||
      !this.draft.pageName.trim() ||
      !this.draft.pageAccessToken.trim()
    ) {
      this.activeTab.set('connection');
      return;
    }

    this.draft.fieldMappings = this.draft.fieldMappings.filter(
      (m) => m.sourceField.trim() && m.targetField.trim()
    );
    this.save.emit(this.draft);
  }
}
