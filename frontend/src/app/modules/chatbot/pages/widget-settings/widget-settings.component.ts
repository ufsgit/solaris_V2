import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AlertService } from '../../../../services/alert.service';
import { AuthService } from '../../../../services/auth.service';
import { ChatbotSelectComponent, ChatbotSelectOption } from '../../components/chatbot-select/chatbot-select.component';
import { ActionButtonComponent } from '../../../../shared/components/action-button/action-button.component';
import { ChatbotApiService } from '../../services/chatbot-api.service';
import { Chatbot, WebsiteWidget } from '../../services/chatbot.models';

@Component({
  selector: 'app-widget-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ChatbotSelectComponent, ActionButtonComponent],
  templateUrl: './widget-settings.component.html',
  styleUrl: './widget-settings.component.scss',
})
export class WidgetSettingsComponent implements OnInit {
  private readonly chatbotApi = inject(ChatbotApiService);
  private readonly alertService = inject(AlertService);
  private readonly authService = inject(AuthService);

  readonly widgets = signal<WebsiteWidget[]>([]);
  readonly websiteBots = signal<Chatbot[]>([]);
  readonly websiteBotOptions = computed<ChatbotSelectOption[]>(() => [
    { label: 'Select a website bot...', value: null },
    ...this.websiteBots().map((b) => ({ label: b.name, value: b.chatbotId })),
  ]);
  readonly positionOptions: ChatbotSelectOption[] = [
    { label: 'Bottom Right', value: 'bottom-right' },
    { label: 'Bottom Left', value: 'bottom-left' },
  ];
  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);

  formWidgetName = '';
  formChatbotId: number | null = null;
  formWelcomeMessage = 'Hi! How can we help you today?';
  formBrandColor = '#2563eb';
  formPosition: 'bottom-right' | 'bottom-left' = 'bottom-right';
  formAllowedDomains = '*';
  formIsActive = true;

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.loadAll();
    }
  }

  loadAll(): void {
    this.loading.set(true);
    this.chatbotApi
      .listWidgets()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.widgets.set(res.data || []),
        error: () => {},
      });

    this.chatbotApi.listChatbots({ channel: 'website' }).subscribe({
      next: (res) => this.websiteBots.set(res.data || []),
      error: () => {},
    });
  }

  openCreateModal(): void {
    const bots = this.websiteBots();
    this.editingId.set(null);
    this.formWidgetName = '';
    this.formChatbotId = bots.length > 0 ? bots[0].chatbotId : null;
    this.formWelcomeMessage = 'Hi! How can we help you today?';
    this.formBrandColor = '#2563eb';
    this.formPosition = 'bottom-right';
    this.formAllowedDomains = '*';
    this.formIsActive = true;
    this.formOpen.set(true);
  }

  openEditModal(widget: WebsiteWidget): void {
    this.editingId.set(widget.widgetId);
    this.formWidgetName = widget.widgetName;
    this.formChatbotId = widget.chatbotId;
    this.formWelcomeMessage = widget.welcomeMessage || '';
    this.formBrandColor = widget.brandColor || '#2563eb';
    this.formPosition = widget.position || 'bottom-right';
    this.formAllowedDomains = (widget.allowedDomains || []).join(', ');
    this.formIsActive = widget.isActive;
    this.formOpen.set(true);
  }

  closeModal(): void {
    this.formOpen.set(false);
  }

  saveWidget(): void {
    const widgetName = this.formWidgetName.trim();
    if (!widgetName || !this.formChatbotId) {
      void this.alertService.error('Widget name and a linked website chatbot are required.');
      return;
    }

    const domains = this.formAllowedDomains
      .split(/[\n,]/)
      .map((d) => d.trim())
      .filter(Boolean);

    const payload = {
      chatbotId: Number(this.formChatbotId),
      widgetName,
      welcomeMessage: this.formWelcomeMessage.trim(),
      brandColor: this.formBrandColor.trim() || '#2563eb',
      position: this.formPosition,
      allowedDomains: domains,
      isActive: this.formIsActive,
    };

    const editId = this.editingId();
    this.saving.set(true);

    const req$ = editId
      ? this.chatbotApi.updateWidget(editId, payload)
      : this.chatbotApi.createWidget(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (res) => {
        void this.alertService.success(res.message || 'Widget saved.');
        this.formOpen.set(false);
        this.loadAll();
      },
      error: () => {},
    });
  }

  deleteWidget(widget: WebsiteWidget): void {
    this.chatbotApi.deleteWidget(widget.widgetId).subscribe({
      next: () => {
        void this.alertService.success(`Deleted widget "${widget.widgetName}".`);
        this.loadAll();
      },
      error: () => {},
    });
  }

  async copyScript(script: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(script);
      void this.alertService.success('Embed script copied to clipboard.');
    } catch {
      void this.alertService.info(script);
    }
  }
}
