import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription, finalize } from 'rxjs';
import { AlertService } from '../../../../services/alert.service';
import { AuthService } from '../../../../services/auth.service';
import { ChatbotSelectComponent, ChatbotSelectOption } from '../../components/chatbot-select/chatbot-select.component';
import { ActionButtonComponent } from '../../../../shared/components/action-button/action-button.component';
import { ChatbotApiService } from '../../services/chatbot-api.service';
import { ChatbotSocketService } from '../../services/chatbot-socket.service';
import { LeadChatbotService } from '../../../leads/lead-chatbot.service';
import {
  AgentUser,
  ChatMessage,
  ContactDetail,
  ConversationStatus,
  ConversationSummary,
  ConversationThreadResponse,
  SocketConversationEvent,
  SocketMessageEvent,
} from '../../services/chatbot.models';

@Component({
  selector: 'app-agent-inbox',
  standalone: true,
  imports: [CommonModule, FormsModule, ChatbotSelectComponent, ActionButtonComponent],
  templateUrl: './agent-inbox.component.html',
  styleUrl: './agent-inbox.component.scss',
})
export class AgentInboxComponent implements OnInit, OnDestroy {
  private readonly chatbotApi = inject(ChatbotApiService);
  private readonly leadChatbotService = inject(LeadChatbotService);
  private readonly socketService = inject(ChatbotSocketService);
  private readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);
  private readonly route = inject(ActivatedRoute);

  @ViewChild('threadScroll') threadScroll?: ElementRef<HTMLDivElement>;

  readonly agentSelectOptions = computed<ChatbotSelectOption[]>(() => [
    { label: 'Unassigned (Bot active)', value: '' },
    ...this.agents().map((ag) => ({
      label: `${ag.userName} (${ag.role})`,
      value: ag.userId,
    })),
  ]);

  readonly channelOptions: ChatbotSelectOption[] = [
    { label: 'All Channels', value: 'all' },
    { label: 'WhatsApp', value: 'whatsapp' },
    { label: 'Facebook', value: 'facebook' },
    { label: 'Instagram', value: 'instagram' },
    { label: 'Website', value: 'website' },
  ];

  private readonly subs = new Subscription();

  readonly statusTabs: Array<{ key: string; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'open', label: 'Open' },
    { key: 'pending', label: 'Pending' },
    { key: 'resolved', label: 'Resolved' },
  ];

  readonly assignedTabs: Array<{ key: string; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'mine', label: 'Mine' },
    { key: 'unassigned', label: 'Unassigned' },
  ];

  // Filters
  readonly statusFilter = signal('all');
  readonly assignedFilter = signal('all');
  readonly channelFilter = signal('all');
  readonly searchQuery = signal('');

  // List & Agents
  readonly conversations = signal<ConversationSummary[]>([]);
  readonly listLoading = signal(false);
  readonly agents = signal<AgentUser[]>([]);

  // Active thread
  readonly selectedConversationId = signal<number | null>(null);
  readonly activeConversation = signal<ConversationThreadResponse['conversation'] | null>(null);
  readonly activeContact = signal<ContactDetail | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly threadLoading = signal(false);

  // Composer
  replyText = '';
  replyAsTemplate = false;
  readonly selectedFile = signal<File | null>(null);
  readonly sending = signal(false);

  // Contact panel form
  contactName = '';
  contactEmail = '';
  contactOptedIn = false;
  contactTags: string[] = [];
  newTagInput = '';
  readonly savingContact = signal(false);
  readonly convertingLead = signal(false);

  readonly currentUserId = computed(() => {
    const id = this.authService.currentUser()?.id;
    return id !== undefined ? Number(id) : null;
  });

  readonly isAdmin = computed(() => {
    const role = (this.authService.currentUser()?.role || '').toLowerCase();
    return role === 'admin' || role === 'superadmin';
  });

  readonly isWindowExpired = computed(() => {
    const conv = this.activeConversation();
    if (!conv) return false;
    return conv.channel !== 'website' && !conv.isWindowOpen;
  });

  ngOnInit(): void {
    const convParam = Number(this.route.snapshot.queryParamMap.get('conversationId'));
    if (Number.isInteger(convParam) && convParam > 0) {
      this.selectedConversationId.set(convParam);
      this.loadThread(convParam, true);
    }

    if (this.authService.isAuthenticated()) {
      this.loadConversations();
      this.loadAgents();
      this.socketService.connect();
      this.leadChatbotService.syncFacebook().subscribe({
        next: (res) => {
          if ((res?.data?.synced || 0) > 0) {
            this.loadConversations();
          }
        },
        error: () => {},
      });
    }

    this.subs.add(
      this.socketService.messageNew$.subscribe((evt) => this.handleIncomingSocketMessage(evt))
    );
    this.subs.add(
      this.socketService.conversationUpdated$.subscribe((evt) =>
        this.handleSocketConversationUpdated(evt)
      )
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  loadConversations(): void {
    this.listLoading.set(true);
    this.chatbotApi
      .listConversations({
        status: this.statusFilter(),
        assigned: this.assignedFilter(),
        channel: this.channelFilter(),
        search: this.searchQuery(),
      })
      .pipe(finalize(() => this.listLoading.set(false)))
      .subscribe({
        next: (res) => this.conversations.set(res.data || []),
        error: () => {},
      });
  }

  loadAgents(): void {
    this.chatbotApi.listAgents().subscribe({
      next: (res) => this.agents.set(res.data || []),
      error: () => {},
    });
  }

  setStatusFilter(status: string): void {
    this.statusFilter.set(status);
    this.loadConversations();
  }

  setAssignedFilter(assigned: string): void {
    this.assignedFilter.set(assigned);
    this.loadConversations();
  }

  onFilterChanged(): void {
    this.loadConversations();
  }

  selectConversation(conv: ConversationSummary): void {
    this.selectedConversationId.set(conv.conversationId);
    this.replyAsTemplate = false;
    this.selectedFile.set(null);
    this.loadThread(conv.conversationId, conv.unreadCount > 0);
  }

  private loadThread(conversationId: number, shouldMarkRead: boolean): void {
    this.threadLoading.set(true);
    this.chatbotApi
      .getConversationMessages(conversationId)
      .pipe(finalize(() => this.threadLoading.set(false)))
      .subscribe({
        next: (res) => {
          this.activeConversation.set(res.data.conversation);
          this.activeContact.set(res.data.contact);
          this.messages.set(res.data.messages || []);
          this.syncContactForm(res.data.contact);
          this.scrollToBottom();

          if (shouldMarkRead) {
            this.markConversationRead(conversationId);
          }
        },
        error: () => {},
      });
  }

  private syncContactForm(contact: ContactDetail): void {
    this.contactName = contact.name || '';
    this.contactEmail = contact.email || '';
    this.contactOptedIn = Boolean(contact.optedIn);
    this.contactTags = [...(contact.tags || [])];
    this.newTagInput = '';
  }

  private markConversationRead(conversationId: number): void {
    this.chatbotApi.updateConversation(conversationId, { markRead: true }).subscribe({
      next: () => {
        this.conversations.update((list) =>
          list.map((c) => (c.conversationId === conversationId ? { ...c, unreadCount: 0 } : c))
        );
      },
      error: () => {},
    });
  }

  // --- Header Actions ---
  assignToMe(): void {
    const convId = this.selectedConversationId();
    const myId = this.currentUserId();
    if (!convId || !myId) return;
    this.updateActiveConversation({ assignedTo: myId }, 'Assigned to you. Bot is now paused.');
  }

  assignToAgent(agentIdRaw: string): void {
    const convId = this.selectedConversationId();
    if (!convId) return;
    if (!agentIdRaw) {
      this.unassignConversation();
      return;
    }
    this.updateActiveConversation(
      { assignedTo: Number(agentIdRaw) },
      'Conversation assigned. Bot is now paused.'
    );
  }

  unassignConversation(): void {
    const convId = this.selectedConversationId();
    if (!convId) return;
    this.updateActiveConversation(
      { assignedTo: null },
      'Conversation unassigned. Bot can now respond again.'
    );
  }

  setConversationStatus(status: ConversationStatus): void {
    const convId = this.selectedConversationId();
    if (!convId) return;
    this.updateActiveConversation({ status }, `Conversation marked as ${status}.`);
  }

  private updateActiveConversation(
    payload: { status?: ConversationStatus; assignedTo?: number | null },
    successMessage: string
  ): void {
    const convId = this.selectedConversationId();
    if (!convId) return;

    this.chatbotApi.updateConversation(convId, payload).subscribe({
      next: (res) => {
        this.activeConversation.set(res.data);
        this.conversations.update((list) =>
          list.map((c) =>
            c.conversationId === convId
              ? {
                  ...c,
                  status: res.data.status,
                  assignedTo: res.data.assignedTo,
                  assignedToName: res.data.assignedToName,
                }
              : c
          )
        );
        void this.alertService.success(successMessage);
      },
      error: () => {},
    });
  }

  // --- Reply Composer ---
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    this.selectedFile.set(file);
    input.value = '';
  }

  clearFile(): void {
    this.selectedFile.set(null);
  }

  sendReply(): void {
    const convId = this.selectedConversationId();
    const text = this.replyText.trim();
    const file = this.selectedFile();

    if (!convId || (!text && !file) || this.sending()) return;

    this.sending.set(true);
    this.chatbotApi
      .sendAgentMessage(convId, {
        content: text,
        messageType: this.replyAsTemplate ? 'template' : undefined,
        file,
      })
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: (res) => {
          this.replyText = '';
          this.selectedFile.set(null);
          this.appendMessageIfMissing(res.data);
          if (res.deliveryWarning) {
            void this.alertService.warning(res.deliveryWarning);
          }
          this.scrollToBottom();
        },
        error: () => {},
      });
  }

  // --- Contact Panel & Solaris CRM Lead ---
  addTag(): void {
    const tag = this.newTagInput.trim();
    if (!tag) return;
    if (!this.contactTags.includes(tag)) {
      this.contactTags = [...this.contactTags, tag];
    }
    this.newTagInput = '';
  }

  removeTag(tag: string): void {
    this.contactTags = this.contactTags.filter((t) => t !== tag);
  }

  saveContact(): void {
    const convId = this.selectedConversationId();
    if (!convId || this.savingContact()) return;

    this.savingContact.set(true);
    this.chatbotApi
      .updateContact(convId, {
        name: this.contactName.trim(),
        email: this.contactEmail.trim() || null,
        tags: this.contactTags,
        optedIn: this.contactOptedIn,
      })
      .pipe(finalize(() => this.savingContact.set(false)))
      .subscribe({
        next: (res) => {
          this.activeContact.set(res.data);
          this.conversations.update((list) =>
            list.map((c) =>
              c.conversationId === convId
                ? { ...c, contactName: res.data.name, contactEmail: res.data.email }
                : c
            )
          );
          void this.alertService.success('Contact details saved.');
        },
        error: () => {},
      });
  }

  createCrmLead(): void {
    const convId = this.selectedConversationId();
    if (!convId || this.convertingLead()) return;

    this.convertingLead.set(true);
    this.chatbotApi
      .convertContactToLead(convId)
      .pipe(finalize(() => this.convertingLead.set(false)))
      .subscribe({
        next: (res) => {
          this.activeContact.update((c) => (c ? { ...c, leadId: res.data.leadId } : c));
          void this.alertService.success(`Linked to Solaris CRM Lead #${res.data.leadId}.`);
        },
        error: () => {},
      });
  }

  // --- Real-Time Socket.IO Handlers ---
  private handleIncomingSocketMessage(evt: SocketMessageEvent): void {
    const isActive = this.selectedConversationId() === evt.conversationId;

    if (isActive) {
      this.appendMessageIfMissing({
        messageId: evt.messageId ?? Date.now(),
        conversationId: evt.conversationId,
        direction: evt.direction,
        senderType: evt.senderType,
        sentBy: evt.sentBy ?? null,
        content: evt.content,
        mediaUrl: evt.mediaUrl ?? null,
        messageType: evt.messageType || 'text',
        status: evt.status || 'sent',
        metadata: evt.metadata ?? null,
        sentAt: evt.sentAt || new Date().toISOString(),
      });

      if (evt.direction === 'inbound') {
        this.activeConversation.update((c) =>
          c ? { ...c, lastInboundAt: evt.sentAt, isWindowOpen: true } : c
        );
        this.markConversationRead(evt.conversationId);
      }

      this.scrollToBottom();
    }

    const exists = this.conversations().some((c) => c.conversationId === evt.conversationId);
    if (!exists) {
      this.loadConversations();
      return;
    }

    this.conversations.update((list) =>
      list
        .map((c) =>
          c.conversationId === evt.conversationId
            ? {
                ...c,
                lastMessagePreview: evt.content || `[${evt.messageType}]`,
                lastMessageAt: evt.sentAt || new Date().toISOString(),
                lastInboundAt: evt.direction === 'inbound' ? evt.sentAt : c.lastInboundAt,
                isWindowOpen: evt.direction === 'inbound' ? true : c.isWindowOpen,
                unreadCount: !isActive && evt.direction === 'inbound' ? c.unreadCount + 1 : c.unreadCount,
              }
            : c
        )
        .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime())
    );
  }

  private handleSocketConversationUpdated(evt: SocketConversationEvent): void {
    const exists = this.conversations().some((c) => c.conversationId === evt.conversationId);
    if (!exists) {
      this.loadConversations();
      return;
    }

    this.conversations.update((list) =>
      list
        .map((c) =>
          c.conversationId === evt.conversationId
            ? {
                ...c,
                status: evt.status ?? c.status,
                assignedTo: evt.assignedTo !== undefined ? evt.assignedTo : c.assignedTo,
                assignedToName:
                  evt.assignedToName !== undefined ? evt.assignedToName : c.assignedToName,
                unreadCount: evt.unreadCount !== undefined ? evt.unreadCount : c.unreadCount,
                lastMessagePreview: evt.lastMessagePreview ?? c.lastMessagePreview,
                lastMessageAt: evt.lastMessageAt ?? c.lastMessageAt,
              }
            : c
        )
        .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime())
    );

    if (this.selectedConversationId() === evt.conversationId) {
      this.activeConversation.update((c) =>
        c
          ? {
              ...c,
              status: evt.status ?? c.status,
              assignedTo: evt.assignedTo !== undefined ? evt.assignedTo : c.assignedTo,
              assignedToName:
                evt.assignedToName !== undefined ? evt.assignedToName : c.assignedToName,
            }
          : c
      );
    }
  }

  private appendMessageIfMissing(msg: ChatMessage): void {
    this.messages.update((list) => {
      if (msg.messageId && list.some((existing) => existing.messageId === msg.messageId)) {
        return list;
      }
      return [...list, msg];
    });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.threadScroll?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    }, 40);
  }

  senderLabel(msg: ChatMessage): string {
    if (msg.senderType === 'customer' || msg.direction === 'inbound') return 'Customer';
    if (msg.senderType === 'bot') return 'Bot';
    return msg.sentByName ? `Agent · ${msg.sentByName}` : 'Agent';
  }

  locationMapUrl(msg: ChatMessage): string | null {
    const loc = msg.metadata?.location;
    if (!loc || loc.latitude === undefined || loc.longitude === undefined) return null;
    return `https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`;
  }
}
