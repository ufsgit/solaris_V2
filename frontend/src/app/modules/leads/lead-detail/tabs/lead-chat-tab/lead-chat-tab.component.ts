import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription, finalize } from 'rxjs';
import { AlertService } from '../../../../../services/alert.service';
import { AuthService } from '../../../../../services/auth.service';
import { ActionButtonComponent } from '../../../../../shared/components/action-button/action-button.component';
import { ChatbotSocketService } from '../../../../chatbot/services/chatbot-socket.service';
import { ChatMessage, SocketMessageEvent } from '../../../../chatbot/services/chatbot.models';
import { LeadChatConversation, LeadChatbotService } from '../../../lead-chatbot.service';

@Component({
  selector: 'app-lead-chat-tab',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent],
  template: `
    <div class="lct-shell">
      @if (loading()) {
        <div class="lct-empty">Loading chat messages...</div>
      } @else if (conversations().length === 0) {
        <div class="lct-empty">
          <strong>No chatbot messages yet</strong>
          <p>When this lead messages on WhatsApp, Facebook, Instagram, or Website chat, the conversation will appear here.</p>
        </div>
      } @else {
        <!-- Channel Switcher & Live Reply Status -->
        <div class="lct-head">
          <div class="lct-channels">
            @for (conv of conversations(); track conv.conversationId) {
              <button
                type="button"
                class="lct-channel-btn"
                [ngClass]="'ch-' + conv.channel"
                [class.active]="activeConversationId() === conv.conversationId"
                (click)="selectConversation(conv.conversationId)"
              >
                @switch (conv.channel) {
                  @case ('facebook') {
                    <svg class="lct-brand-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.908 1.438 5.504 3.686 7.2V22l3.368-1.85c.898.248 1.85.382 2.946.382 5.523 0 10-4.145 10-9.243C22 6.145 17.523 2 12 2Zm1.06 12.44-2.548-2.718-4.97 2.718 5.468-5.805 2.61 2.718 4.908-2.718-5.468 5.805Z"/>
                    </svg>
                  }
                  @case ('whatsapp') {
                    <svg class="lct-brand-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .38.01.55.01.18 0 .42-.07.66.5.24.58.82 2.01.89 2.16.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.3.38-.43.51-.14.15-.29.31-.13.6.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.14.48.22.55.34.07.12.07.7-.17 1.38Z"/>
                    </svg>
                  }
                  @case ('instagram') {
                    <svg class="lct-brand-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" rx="5"/>
                      <circle cx="12" cy="12" r="4"/>
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>
                    </svg>
                  }
                  @default {
                    <svg class="lct-brand-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <circle cx="12" cy="12" r="9"/>
                      <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>
                    </svg>
                  }
                }
                <span class="lct-channel-name">{{ conv.channel | titlecase }}</span>
                @if (conv.unreadCount > 0) {
                  <span class="lct-unread">{{ conv.unreadCount }}</span>
                }
              </button>
            }
          </div>

          <div class="lct-head-meta">
            @if (activeConversation(); as activeConv) {
              @if (activeConv.channel === 'website' || activeConv.isWindowOpen) {
                <span class="lct-window-pill is-open">
                  <span class="lct-window-dot"></span>
                  Live Reply Ready
                </span>
              } @else {
                <span class="lct-window-pill is-expired">24h Window Expired</span>
              }
            }
          </div>
        </div>

        <!-- Messages Thread -->
        <div class="lct-messages" #threadScroll>
          @if (messages().length === 0) {
            <div class="lct-empty-thread">No messages in this conversation yet.</div>
          } @else {
            @for (msg of messages(); track msg.messageId) {
              <div
                class="lct-msg-row"
                [class.inbound]="msg.direction === 'inbound'"
                [class.outbound]="msg.direction === 'outbound'"
              >
                <div class="lct-bubble">
                  <div class="lct-meta">
                    <span>
                      {{
                        msg.senderType === 'customer'
                          ? 'Customer'
                          : msg.senderType === 'bot'
                            ? 'Bot'
                            : (msg.sentByName || 'Agent')
                      }}
                    </span>
                    <span>{{ msg.sentAt | date: 'short' }}</span>
                  </div>
                  @if (msg.mediaUrl) {
                    <a class="lct-media-link" [href]="msg.mediaUrl" target="_blank" rel="noopener">
                      View {{ msg.messageType }} attachment
                    </a>
                  }
                  @if (msg.content) {
                    <div class="lct-text">{{ msg.content }}</div>
                  }
                </div>
              </div>
            }
          }
        </div>

        <!-- Reply Composer -->
        <form class="lct-composer" (ngSubmit)="sendReply()">
          @if (isWindowExpired()) {
            <div class="lct-window-warn">
              24-hour Meta customer reply window has expired for this conversation.
            </div>
          }
          <div class="lct-composer-row">
            <input
              type="text"
              name="replyContent"
              [(ngModel)]="replyText"
              placeholder="Type a reply to customer..."
              [disabled]="sending() || isWindowExpired()"
            />
            <app-action-button
              type="submit"
              variant="primary"
              size="sm"
              label="Send"
              loadingText="Sending..."
              [loading]="sending()"
              [disabled]="sending() || isWindowExpired() || !replyText.trim()"
              [fullWidth]="false"
            ></app-action-button>
          </div>
        </form>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
        height: 100%;
      }
      .lct-shell {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 460px;
        height: 100%;
        background: var(--color-surface, #ffffff);
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
      }
      .lct-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 20px;
        border-bottom: 1px solid var(--color-border, #e2e8f0);
        background: var(--color-surface-subtle, #f8fafc);
        flex-wrap: wrap;
        flex-shrink: 0;
      }
      .lct-channels {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .lct-channel-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 7px 14px;
        border-radius: 999px;
        border: 1px solid var(--color-border, #e2e8f0);
        background: var(--color-surface, #ffffff);
        color: var(--color-text, #0f172a);
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.18s ease;
      }
      .lct-channel-btn:hover {
        transform: translateY(-1px);
      }
      .lct-brand-icon {
        width: 15px;
        height: 15px;
        flex-shrink: 0;
      }
      .lct-channel-name {
        letter-spacing: -0.01em;
      }
      .lct-channel-btn.ch-facebook {
        color: #1877f2;
        background: rgba(24, 119, 242, 0.08);
        border-color: rgba(24, 119, 242, 0.24);
      }
      .lct-channel-btn.ch-facebook.active {
        background: rgba(24, 119, 242, 0.13);
        border-color: rgba(24, 119, 242, 0.48);
        box-shadow: 0 4px 12px rgba(24, 119, 242, 0.16);
      }
      .lct-channel-btn.ch-whatsapp {
        color: #16a34a;
        background: rgba(22, 163, 74, 0.08);
        border-color: rgba(22, 163, 74, 0.24);
      }
      .lct-channel-btn.ch-whatsapp.active {
        background: rgba(22, 163, 74, 0.13);
        border-color: rgba(22, 163, 74, 0.48);
        box-shadow: 0 4px 12px rgba(22, 163, 74, 0.16);
      }
      .lct-channel-btn.ch-instagram {
        color: #e1306c;
        background: rgba(225, 48, 108, 0.08);
        border-color: rgba(225, 48, 108, 0.24);
      }
      .lct-channel-btn.ch-instagram.active {
        background: rgba(225, 48, 108, 0.13);
        border-color: rgba(225, 48, 108, 0.48);
        box-shadow: 0 4px 12px rgba(225, 48, 108, 0.16);
      }
      .lct-channel-btn.ch-website {
        color: #7c3aed;
        background: rgba(124, 58, 237, 0.08);
        border-color: rgba(124, 58, 237, 0.24);
      }
      .lct-channel-btn.ch-website.active {
        background: rgba(124, 58, 237, 0.13);
        border-color: rgba(124, 58, 237, 0.48);
        box-shadow: 0 4px 12px rgba(124, 58, 237, 0.16);
      }
      .lct-head-meta {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .lct-window-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        font-weight: 600;
        padding: 5px 11px;
        border-radius: 999px;
      }
      .lct-window-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #10b981;
      }
      .lct-window-pill.is-open {
        background: rgba(16, 185, 129, 0.1);
        color: #059669;
        border: 1px solid rgba(16, 185, 129, 0.22);
      }
      .lct-window-pill.is-expired {
        background: rgba(245, 158, 11, 0.1);
        color: #d97706;
        border: 1px solid rgba(245, 158, 11, 0.22);
      }
      .lct-unread {
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 999px;
        background: var(--color-primary, #2563eb);
        color: #fff;
        font-size: 10px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .lct-messages {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 22px 26px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        background:
          radial-gradient(circle at 18% 0%, var(--color-primary-glow, rgba(37, 99, 235, 0.05)), transparent 55%),
          var(--color-bg, #f8fafc);
        scrollbar-width: thin;
      }
      .lct-msg-row {
        display: flex;
      }
      .lct-msg-row.inbound {
        justify-content: flex-start;
      }
      .lct-msg-row.outbound {
        justify-content: flex-end;
      }
      .lct-bubble {
        min-width: 200px;
        max-width: min(68%, 540px);
        padding: 11px 15px;
        border-radius: 16px;
        border: 1px solid var(--color-border, #e2e8f0);
        background: var(--color-surface, #ffffff);
        color: var(--color-text, #0f172a);
        font-size: 13.5px;
        line-height: 1.5;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      }
      .lct-msg-row.inbound .lct-bubble {
        border-bottom-left-radius: 4px;
      }
      .lct-msg-row.outbound .lct-bubble {
        background: linear-gradient(
          135deg,
          color-mix(in srgb, var(--color-primary, #2563eb) 13%, var(--color-surface, #ffffff)),
          color-mix(in srgb, var(--color-primary, #2563eb) 6%, var(--color-surface, #ffffff))
        );
        border-color: var(--color-primary-border, #bfdbfe);
        border-bottom-right-radius: 4px;
      }
      .lct-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        font-size: 10.5px;
        font-weight: 600;
        color: var(--color-text-muted, #64748b);
        margin-bottom: 5px;
        font-variant-numeric: tabular-nums;
      }
      .lct-text {
        white-space: pre-wrap;
        word-break: break-word;
      }
      .lct-media-link {
        display: inline-block;
        margin-bottom: 4px;
        font-size: 12px;
        font-weight: 600;
        color: var(--color-primary, #2563eb);
      }
      .lct-composer {
        flex-shrink: 0;
        padding: 14px 20px;
        border-top: 1px solid var(--color-border, #e2e8f0);
        background: var(--color-surface, #ffffff);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .lct-window-warn {
        font-size: 11.5px;
        color: var(--color-warning-text, #b45309);
      }
      .lct-composer-row {
        display: flex;
        gap: 10px;
        align-items: center;
        padding: 5px 6px 5px 14px;
        border-radius: 14px;
        border: 1px solid var(--color-input-border, #cbd5e1);
        background: var(--color-surface-subtle, #f8fafc);
        transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
      }
      .lct-composer-row:focus-within {
        border-color: var(--color-primary, #2563eb);
        background: var(--color-surface, #ffffff);
        box-shadow: 0 0 0 3px var(--color-primary-ring, rgba(37, 99, 235, 0.14));
      }
      .lct-composer-row input {
        flex: 1;
        min-width: 0;
        height: 36px;
        padding: 0;
        border: none;
        background: transparent;
        color: var(--color-text, #0f172a);
        font-size: 13.5px;
      }
      .lct-composer-row input:focus {
        outline: none;
      }
      .lct-empty,
      .lct-empty-thread {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 24px;
        color: var(--color-text-muted, #64748b);
        font-size: 13px;
        gap: 6px;
      }
    `,
  ],
})
export class LeadChatTabComponent implements OnInit, OnChanges, OnDestroy {
  private readonly leadChatbotService = inject(LeadChatbotService);
  private readonly socketService = inject(ChatbotSocketService);
  private readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);

  @Input({ required: true }) leadId!: number;
  @Input() initialConversationId: number | null = null;
  @ViewChild('threadScroll') threadScroll?: ElementRef<HTMLDivElement>;

  readonly loading = signal(false);
  readonly sending = signal(false);
  readonly conversations = signal<LeadChatConversation[]>([]);
  readonly activeConversationId = signal<number | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  replyText = '';

  private readonly subs = new Subscription();

  readonly activeConversation = computed(() => {
    const id = this.activeConversationId();
    return this.conversations().find((c) => c.conversationId === id) || null;
  });

  readonly isWindowExpired = computed(() => {
    const conv = this.activeConversation();
    if (!conv) return false;
    return conv.channel !== 'website' && !conv.isWindowOpen;
  });

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.socketService.connect();
    }

    this.subs.add(
      this.socketService.messageNew$.subscribe((evt) => this.handleSocketMessage(evt))
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['leadId'] || changes['initialConversationId']) && this.leadId) {
      this.loadMessages(this.initialConversationId);
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  loadMessages(conversationId?: number | null): void {
    this.loading.set(true);
    this.leadChatbotService
      .getLeadMessages(this.leadId, conversationId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          const data = res?.data;
          const convs = data?.conversations || [];
          const activeId = data?.activeConversationId || convs[0]?.conversationId || null;
          this.conversations.set(convs);
          this.activeConversationId.set(activeId);
          this.messages.set(data?.messages || []);
          this.scrollToBottom();

          const activeConv = convs.find((c) => c.conversationId === activeId) || null;
          if (activeId && (activeConv?.unreadCount || 0) > 0) {
            this.markAsRead(activeId);
          }
        },
        error: () => {},
      });
  }

  selectConversation(conversationId: number): void {
    if (this.activeConversationId() === conversationId) return;
    this.activeConversationId.set(conversationId);
    this.loadMessages(conversationId);
  }

  sendReply(): void {
    const text = this.replyText.trim();
    const convId = this.activeConversationId();
    if (!text || !convId || this.sending()) return;

    this.sending.set(true);
    this.leadChatbotService
      .replyToLeadChat(this.leadId, {
        conversationId: convId,
        content: text,
        messageType: 'text',
      })
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: (res) => {
          this.replyText = '';
          if (res?.data) {
            this.appendMessageIfMissing(res.data);
          }
          if (res?.deliveryWarning) {
            void this.alertService.info(res.deliveryWarning);
          }
        },
        error: (err) => {
          const msg = err?.error?.message || 'Failed to send reply.';
          void this.alertService.error(msg);
        },
      });
  }

  private markAsRead(conversationId: number): void {
    this.leadChatbotService.markLeadChatRead(this.leadId, conversationId).subscribe({
      next: () => {
        this.conversations.update((list) =>
          list.map((c) => (c.conversationId === conversationId ? { ...c, unreadCount: 0 } : c))
        );
      },
      error: () => {},
    });
  }

  private handleSocketMessage(evt: SocketMessageEvent): void {
    const activeConvId = this.activeConversationId();
    const matchesLead = Number(evt.leadId || evt.contactId) === Number(this.leadId);
    const matchesConv = activeConvId && Number(evt.conversationId) === Number(activeConvId);

    if (!matchesLead && !matchesConv) return;

    if (matchesConv) {
      this.appendMessageIfMissing({
        messageId: evt.messageId || Date.now(),
        conversationId: evt.conversationId,
        direction: evt.direction,
        senderType: evt.senderType,
        sentBy: evt.sentBy ?? null,
        content: evt.content,
        mediaUrl: evt.mediaUrl ?? null,
        messageType: evt.messageType,
        status: evt.status || 'sent',
        metadata: evt.metadata ?? null,
        sentAt: evt.sentAt,
      });

      if (evt.direction === 'inbound') {
        this.markAsRead(evt.conversationId);
      }
    } else if (matchesLead) {
      this.loadMessages(this.activeConversationId());
    }
  }

  private appendMessageIfMissing(msg: ChatMessage): void {
    const exists = this.messages().some(
      (m) => m.messageId === msg.messageId && msg.messageId > 0
    );
    if (exists) return;
    this.messages.update((list) => [...list, msg]);
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.threadScroll?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    }, 30);
  }
}
