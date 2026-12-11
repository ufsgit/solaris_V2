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
import {
  ChatChannel,
  Chatbot,
  ChatbotAnalytics,
  FlowButton,
} from '../../services/chatbot.models';

interface TestMessage {
  sender: 'user' | 'bot';
  text: string;
  buttons?: FlowButton[];
  meta?: string;
}

@Component({
  selector: 'app-bot-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ChatbotSelectComponent, ActionButtonComponent],
  templateUrl: './bot-list.component.html',
  styleUrl: './bot-list.component.scss',
})
export class BotListComponent implements OnInit {
  readonly channelOptions: ChatbotSelectOption[] = [
    { label: 'All Channels', value: 'all' },
    { label: 'WhatsApp', value: 'whatsapp' },
    { label: 'Facebook', value: 'facebook' },
    { label: 'Instagram', value: 'instagram' },
    { label: 'Website Widget', value: 'website' },
  ];

  readonly modalChannelOptions: ChatbotSelectOption[] = [
    { label: 'WhatsApp', value: 'whatsapp' },
    { label: 'Facebook', value: 'facebook' },
    { label: 'Instagram', value: 'instagram' },
    { label: 'Website Widget', value: 'website' },
  ];
  private readonly chatbotApi = inject(ChatbotApiService);
  private readonly alertService = inject(AlertService);
  private readonly authService = inject(AuthService);

  readonly channels: ChatChannel[] = ['whatsapp', 'facebook', 'instagram', 'website'];

  readonly bots = signal<Chatbot[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly searchQuery = signal('');
  readonly channelFilter = signal<string>('all');

  // Create / Edit Modal
  readonly formOpen = signal(false);
  readonly editingBotId = signal<number | null>(null);
  formName = '';
  formChannel: ChatChannel = 'whatsapp';
  formKeywords = '*';
  formIsActive = true;
  formIsWelcome = false;

  // Test Bot Modal
  readonly testBot = signal<Chatbot | null>(null);
  readonly testMessages = signal<TestMessage[]>([]);
  readonly testCurrentNodeId = signal<string | null>(null);
  readonly testSessionData = signal<Record<string, unknown>>({});
  readonly testSending = signal(false);
  testInput = '';

  // Analytics Modal
  readonly analyticsOpen = signal(false);
  readonly analyticsLoading = signal(false);
  readonly analyticsData = signal<ChatbotAnalytics | null>(null);

  // Delete Confirmation Modal
  readonly deleteTarget = signal<Chatbot | null>(null);
  readonly deleting = signal(false);

  readonly filteredBots = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const ch = this.channelFilter();
    return this.bots().filter((b) => {
      if (ch !== 'all' && b.channel !== ch) return false;
      if (!q) return true;
      const kwStr = (b.triggerKeywords || []).join(' ').toLowerCase();
      return b.name.toLowerCase().includes(q) || kwStr.includes(q) || b.channel.includes(q);
    });
  });

  readonly activeBotsCount = computed(() => this.bots().filter((b) => b.isActive).length);
  readonly totalActiveSessions = computed(() =>
    this.bots().reduce((sum, b) => sum + (b.activeSessions || 0), 0)
  );
  readonly activeChannelsCount = computed(() => new Set(this.bots().map((b) => b.channel)).size);

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.loadBots();
    }
  }

  loadBots(): void {
    this.loading.set(true);
    this.chatbotApi
      .listChatbots()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.bots.set(res.data || []),
        error: () => {},
      });
  }

  openCreateModal(): void {
    this.editingBotId.set(null);
    this.formName = '';
    this.formChannel = 'whatsapp';
    this.formKeywords = '*';
    this.formIsActive = true;
    this.formIsWelcome = false;
    this.formOpen.set(true);
  }

  openEditModal(bot: Chatbot): void {
    this.editingBotId.set(bot.chatbotId);
    this.formName = bot.name;
    this.formChannel = bot.channel;
    this.formKeywords = (bot.triggerKeywords || []).join(', ');
    this.formIsActive = bot.isActive;
    this.formIsWelcome = bot.isWelcome;
    this.formOpen.set(true);
  }

  closeFormModal(): void {
    this.formOpen.set(false);
  }

  saveBot(): void {
    const name = this.formName.trim();
    if (!name) {
      void this.alertService.error('Bot name is required.');
      return;
    }

    const keywords = this.formKeywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    const payload = {
      name,
      channel: this.formChannel,
      triggerKeywords: keywords.length > 0 ? keywords : ['*'],
      isActive: this.formIsActive,
      isWelcome: this.formIsWelcome,
    };

    const editId = this.editingBotId();
    this.saving.set(true);

    const request$ = editId
      ? this.chatbotApi.updateChatbot(editId, payload)
      : this.chatbotApi.createChatbot(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (res) => {
        void this.alertService.success(res.message || (editId ? 'Chatbot updated.' : 'Chatbot created.'));
        this.formOpen.set(false);
        this.loadBots();
      },
      error: () => {},
    });
  }

  onToggleStatus(bot: Chatbot): void {
    const nextState = !bot.isActive;
    this.chatbotApi.toggleChatbotStatus(bot.chatbotId, nextState).subscribe({
      next: () => {
        this.bots.update((list) =>
          list.map((item) =>
            item.chatbotId === bot.chatbotId ? { ...item, isActive: nextState } : item
          )
        );
      },
      error: () => {},
    });
  }

  confirmDelete(bot: Chatbot): void {
    this.deleteTarget.set(bot);
  }

  cancelDelete(): void {
    this.deleteTarget.set(null);
  }

  executeDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.chatbotApi
      .deleteChatbot(target.chatbotId)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: () => {
          void this.alertService.success(`Deleted "${target.name}".`);
          this.deleteTarget.set(null);
          this.loadBots();
        },
        error: () => {},
      });
  }

  // --- Test Bot Simulator ---
  openTestModal(bot: Chatbot): void {
    this.testBot.set(bot);
    this.resetTestSession();
  }

  closeTestModal(): void {
    this.testBot.set(null);
  }

  resetTestSession(): void {
    this.testMessages.set([]);
    this.testCurrentNodeId.set(null);
    this.testSessionData.set({});
    this.testInput = '';
  }

  sendTestMessage(overrideText?: string, displayLabel?: string): void {
    const bot = this.testBot();
    const raw = (overrideText ?? this.testInput).trim();
    if (!bot || !raw || this.testSending()) return;

    if (overrideText === undefined) {
      this.testInput = '';
    }

    this.testMessages.update((msgs) => [...msgs, { sender: 'user', text: displayLabel || raw }]);
    this.testSending.set(true);

    this.chatbotApi
      .testChatbot(bot.chatbotId, {
        message: raw,
        currentNodeId: this.testCurrentNodeId(),
        sessionData: this.testSessionData(),
      })
      .pipe(finalize(() => this.testSending.set(false)))
      .subscribe({
        next: (res) => {
          const data = res.data;
          const metaParts: string[] = [];
          if (data.action) metaParts.push(`action: ${data.action}`);
          if (data.nextNodeId) metaParts.push(`next: ${data.nextNodeId}`);
          if (data.deleteSession) metaParts.push('session ended');

          this.testMessages.update((msgs) => [
            ...msgs,
            {
              sender: 'bot',
              text: data.reply,
              buttons: data.buttons || [],
              meta: metaParts.join(' · '),
            },
          ]);

          if (data.deleteSession) {
            this.testCurrentNodeId.set(null);
            this.testSessionData.set({});
          } else {
            this.testCurrentNodeId.set(data.nextNodeId);
            this.testSessionData.set(data.sessionData || {});
          }
        },
        error: () => {},
      });
  }

  // --- Analytics Modal ---
  openAnalyticsModal(bot: Chatbot): void {
    this.analyticsData.set(null);
    this.analyticsOpen.set(true);
    this.analyticsLoading.set(true);
    this.chatbotApi
      .getChatbotAnalytics(bot.chatbotId)
      .pipe(finalize(() => this.analyticsLoading.set(false)))
      .subscribe({
        next: (res) => this.analyticsData.set(res.data),
        error: () => {},
      });
  }

  closeAnalyticsModal(): void {
    this.analyticsOpen.set(false);
  }

  hasSessionData(): boolean {
    const data = this.testSessionData();
    return Object.keys(data).some((k) => !k.startsWith('_'));
  }

  displaySessionEntries(): Array<{ key: string; value: string }> {
    return Object.entries(this.testSessionData())
      .filter(([k]) => !k.startsWith('_'))
      .map(([key, value]) => ({ key, value: String(value) }));
  }
}
