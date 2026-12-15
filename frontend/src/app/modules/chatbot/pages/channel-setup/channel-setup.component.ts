import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { Campaign } from '../../../../models/campaign.model';
import { AlertService } from '../../../../services/alert.service';
import { AuthService } from '../../../../services/auth.service';
import { CampaignService } from '../../../../services/campaign.service';
import { ChatbotSelectComponent, ChatbotSelectOption } from '../../components/chatbot-select/chatbot-select.component';
import { ActionButtonComponent } from '../../../../shared/components/action-button/action-button.component';
import { ChatbotApiService } from '../../services/chatbot-api.service';
import { SocialAccount, SocialPlatform } from '../../services/chatbot.models';

@Component({
  selector: 'app-channel-setup',
  standalone: true,
  imports: [CommonModule, FormsModule, ChatbotSelectComponent, ActionButtonComponent],
  templateUrl: './channel-setup.component.html',
  styleUrl: './channel-setup.component.scss',
})
export class ChannelSetupComponent implements OnInit {
  private readonly chatbotApi = inject(ChatbotApiService);
  private readonly campaignService = inject(CampaignService);
  private readonly alertService = inject(AlertService);
  private readonly authService = inject(AuthService);

  readonly platforms: SocialPlatform[] = ['whatsapp', 'facebook', 'instagram'];
  readonly platformOptions: ChatbotSelectOption[] = [
    { label: 'WhatsApp', value: 'whatsapp' },
    { label: 'Facebook', value: 'facebook' },
    { label: 'Instagram', value: 'instagram' },
  ];

  readonly accounts = signal<SocialAccount[]>([]);
  readonly campaigns = signal<Campaign[]>([]);
  readonly editingCampaign = signal<{ id: number; name: string } | null>(null);
  readonly campaignOptions = computed<ChatbotSelectOption[]>(() => {
    const opts: ChatbotSelectOption[] = this.campaigns().map((c) => ({
      label: c.campaignName,
      value: c.campaignId,
    }));
    const current = this.editingCampaign();
    if (current && !opts.some((o) => o.value === current.id)) {
      opts.unshift({ label: `${current.name} (Inactive)`, value: current.id });
    }
    return opts;
  });
  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);

  formCampaignId: number | null = null;
  formPlatform: SocialPlatform = 'whatsapp';
  formAccountName = '';
  formPhoneNumber = '';
  formPhoneId = '';
  formAccountId = '';
  formToken = '';
  formVerifyToken = '';
  formWabaId = '';
  formAppId = '';
  formIsActive = true;

  get webhookEndpoints(): Array<{ label: string; platform: SocialPlatform; url: string }> {
    const base = this.chatbotApi.getBackendOrigin();
    return [
      { label: 'WhatsApp', platform: 'whatsapp', url: `${base}/api/webhooks/whatsapp` },
      { label: 'Facebook Messenger', platform: 'facebook', url: `${base}/api/webhooks/facebook` },
      { label: 'Instagram Messaging', platform: 'instagram', url: `${base}/api/webhooks/instagram` },
    ];
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.loadAccounts();
      this.loadCampaigns();
    }
  }

  loadAccounts(): void {
    this.loading.set(true);
    this.chatbotApi
      .listSocialAccounts()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.accounts.set(res.data || []),
        error: () => {},
      });
  }

  loadCampaigns(): void {
    this.campaignService.getCampaigns({ status: 'active', page: 1, limit: 100 }).subscribe({
      next: (res) => this.campaigns.set(res.data || []),
      error: () => {},
    });
  }

  openCreateModal(): void {
    if (this.campaigns().length === 0) {
      this.loadCampaigns();
    }
    this.editingId.set(null);
    this.editingCampaign.set(null);
    this.formCampaignId = null;
    this.formPlatform = 'whatsapp';
    this.formAccountName = '';
    this.formPhoneNumber = '';
    this.formPhoneId = '';
    this.formAccountId = '';
    this.formToken = '';
    this.formVerifyToken = this.generateVerifyToken();
    this.formWabaId = '';
    this.formAppId = '';
    this.formIsActive = true;
    this.formOpen.set(true);
  }

  openEditModal(acc: SocialAccount): void {
    if (this.campaigns().length === 0) {
      this.loadCampaigns();
    }
    this.editingId.set(acc.socialAccountId);
    this.formCampaignId = acc.campaignId ?? null;
    this.editingCampaign.set(
      acc.campaignId && acc.campaignName ? { id: acc.campaignId, name: acc.campaignName } : null
    );
    this.formPlatform = acc.platform;
    this.formAccountName = acc.accountName;
    this.formPhoneNumber = acc.phoneNumber || '';
    this.formPhoneId = acc.phoneId || '';
    this.formAccountId = acc.accountId || '';
    this.formToken = '';
    this.formVerifyToken = acc.verifyToken || '';
    this.formWabaId = acc.wabaId || '';
    this.formAppId = acc.appId || '';
    this.formIsActive = acc.isActive;
    this.formOpen.set(true);
  }

  closeModal(): void {
    this.formOpen.set(false);
  }

  regenerateVerifyToken(): void {
    this.formVerifyToken = this.generateVerifyToken();
  }

  private generateVerifyToken(): string {
    return `solaris_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
  }

  saveAccount(): void {
    const accountName = this.formAccountName.trim();
    if (!accountName) {
      void this.alertService.error('Account name is required.');
      return;
    }

    if (!this.formCampaignId) {
      void this.alertService.error('Campaign is required.');
      return;
    }

    const editId = this.editingId();
    if (!editId && !this.formToken.trim()) {
      void this.alertService.error('Access token is required when connecting a new account.');
      return;
    }

    const payload = {
      campaignId: Number(this.formCampaignId),
      platform: this.formPlatform,
      accountName,
      phoneNumber: this.formPhoneNumber.trim(),
      phoneId: this.formPhoneId.trim(),
      accountId: this.formAccountId.trim(),
      token: this.formToken.trim() || undefined,
      verifyToken: this.formVerifyToken.trim(),
      wabaId: this.formWabaId.trim(),
      appId: this.formAppId.trim(),
      isActive: this.formIsActive,
    };

    this.saving.set(true);
    const req$ = editId
      ? this.chatbotApi.updateSocialAccount(editId, payload)
      : this.chatbotApi.createSocialAccount(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (res) => {
        void this.alertService.success(res.message || 'Social account saved.');
        this.formOpen.set(false);
        this.loadAccounts();
      },
      error: () => {},
    });
  }

  deleteAccount(acc: SocialAccount): void {
    this.chatbotApi.deleteSocialAccount(acc.socialAccountId).subscribe({
      next: () => {
        void this.alertService.success(`Disconnected "${acc.accountName}".`);
        this.loadAccounts();
      },
      error: () => {},
    });
  }

  async copyText(value: string, label: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      void this.alertService.success(`${label} copied to clipboard.`);
    } catch {
      void this.alertService.info(`Copy manually: ${value}`);
    }
  }
}
