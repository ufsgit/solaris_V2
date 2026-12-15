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
import { Router } from '@angular/router';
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
        <!-- Channel Switcher -->
        <div class="lct-head">
          <div class="lct-channels">
            @for (conv of conversations(); track conv.conversationId) {
              <button
                type="button"
                class="lct-channel-btn"
                [class.active]="activeConversationId() === conv.conversationId"
                (click)="selectConversation(conv.conversationId)"
              >
                <span class="lct-channel-pill" [class]="'ch-' + conv.channel">{{ conv.channel }}</span>
                <span class="lct-status">{{ conv.status }}</span>
                @if (conv.unreadCount > 0) {
                  <span class="lct-unread">{{ conv.unreadCount }}</span>
                }
              </button>
            }
          </div>

          @if (activeConversationId(); as convId) {
            <app-action-button
              variant="secondary"
              size="sm"
              label="Open in Inbox"
              [fullWidth]="false"
              (pressed)="openInFullInbox(convId)"
            ></app-action-button>
          }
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
        border-radius: 14px;
        overflow: hidden;
      }
      .lct-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 18px;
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
        padding: 6px 13px;
        border-radius: 999px;
        border: 1px solid var(--color-border, #e2e8f0);
        background: var(--color-surface, #ffffff);
        color: var(--color-text, #0f172a);
        font-size: 12px;
        cursor: pointer;
        transition: all 0.16s ease;
      }
      .lct-channel-btn:hover {
        border-color: var(--color-border-hover, #cbd5e1);
      }
      .lct-channel-btn.active {
        border-color: var(--color-primary, #2563eb);
        background: var(--color-primary-soft, #eff6ff);
        box-shadow: 0 2px 8px var(--color-primary-ring, rgba(37, 99, 235, 0.12));
      }
      .lct-channel-pill {
        font-weight: 700;
        text-transform: uppercase;
        font-size: 10.5px;
        letter-spacing: 0.03em;
      }
      .lct-channel-pill.ch-whatsapp { color: #16a34a; }
      .lct-channel-pill.ch-facebook { color: #2563eb; }
      .lct-channel-pill.ch-instagram { color: #db2777; }
      .lct-channel-pill.ch-website { color: #7c3aed; }
      .lct-status {
        font-size: 11px;
        font-weight: 500;
        color: var(--color-text-muted, #64748b);
        text-transform: capitalize;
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
        padding: 18px 22px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        background: var(--color-bg, #f8fafc);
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
        min-width: 180px;
        max-width: min(68%, 540px);
        padding: 10px 14px;
        border-radius: 14px;
        border: 1px solid var(--color-border, #e2e8f0);
        background: var(--color-surface, #ffffff);
        color: var(--color-text, #0f172a);
        font-size: 13.5px;
        line-height: 1.48;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
      }
      .lct-msg-row.inbound .lct-bubble {
        border-bottom-left-radius: 4px;
      }
      .lct-msg-row.outbound .lct-bubble {
        background: var(--color-primary-soft, #eff6ff);
        border-color: var(--color-primary-border, #bfdbfe);
        border-bottom-right-radius: 4px;
      }
      .lct-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        font-size: 10.5px;
        font-weight: 600;
        color: var(--color-text-muted, #64748b);
        margin-bottom: 4px;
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
        padding: 12px 18px;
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
      }
      .lct-composer-row input {
        flex: 1;
        min-width: 0;
        height: 40px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid var(--color-input-border, #cbd5e1);
        background: var(--color-surface-subtle, #f8fafc);
        color: var(--color-text, #0f172a);
        font-size: 13.5px;
        transition: border-color 0.16s ease, box-shadow 0.16s ease;
      }
      .lct-composer-row input:focus {
        outline: none;
        border-color: var(--color-primary, #2563eb);
        box-shadow: 0 0 0 3px var(--color-primary-ring, rgba(37, 99, 235, 0.14));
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
  private readonly router = inject(Router);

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

    if (this.leadId) {
      this.loadMessages(this.initialConversationId);
    }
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

          if (activeId) {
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

  openInFullInbox(conversationId: number): void {
    void this.router.navigate(['/chatbot/inbox'], {
      queryParams: { conversationId },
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
