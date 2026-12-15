import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../services/api.service';
import {
  ApiResponse,
  ChatChannel,
  ChatMessage,
  ConversationStatus,
} from '../chatbot/services/chatbot.models';

export interface LeadUnreadSummary {
  leadId: number;
  totalUnread: number;
  latestConversationId: number | null;
  latestChannel: ChatChannel | null;
  lastMessageAt: string | null;
  lastMessagePreview: string;
}

export interface LeadChatConversation {
  conversationId: number;
  leadId: number;
  channel: ChatChannel;
  status: ConversationStatus;
  assignedTo: number | null;
  assignedToName: string | null;
  unreadCount: number;
  lastMessagePreview: string;
  lastInboundAt: string | null;
  lastMessageAt: string;
  isWindowOpen: boolean;
}

export interface LeadChatThreadResponse {
  leadId: number;
  activeConversationId: number | null;
  conversations: LeadChatConversation[];
  messages: ChatMessage[];
}

@Injectable({ providedIn: 'root' })
export class LeadChatbotService {
  private readonly api = inject(ApiService);

  getUnreadMap(): Observable<ApiResponse<Record<number, LeadUnreadSummary | undefined>>> {
    return this.api.get<ApiResponse<Record<number, LeadUnreadSummary | undefined>>>(
      '/web/lead-chatbot/unread-map'
    );
  }

  getLeadMessages(
    leadId: number,
    conversationId?: number | null
  ): Observable<ApiResponse<LeadChatThreadResponse>> {
    const params: Record<string, string> = {};
    if (conversationId) {
      params['conversationId'] = String(conversationId);
    }
    return this.api.get<ApiResponse<LeadChatThreadResponse>>(
      `/web/lead-chatbot/${leadId}/messages`,
      params
    );
  }

  replyToLeadChat(
    leadId: number,
    payload: {
      conversationId?: number | null;
      content?: string;
      messageType?: string;
      file?: File | null;
    }
  ): Observable<ApiResponse<ChatMessage>> {
    if (payload.file) {
      const formData = new FormData();
      if (payload.conversationId) formData.append('conversationId', String(payload.conversationId));
      if (payload.content) formData.append('content', payload.content);
      if (payload.messageType) formData.append('messageType', payload.messageType);
      formData.append('file', payload.file);
      return this.api.post<ApiResponse<ChatMessage>>(
        `/web/lead-chatbot/${leadId}/reply`,
        formData
      );
    }

    return this.api.post<ApiResponse<ChatMessage>>(`/web/lead-chatbot/${leadId}/reply`, {
      conversationId: payload.conversationId || null,
      content: payload.content || '',
      messageType: payload.messageType || 'text',
    });
  }

  markLeadChatRead(
    leadId: number,
    conversationId?: number | null
  ): Observable<ApiResponse<{ leadId: number; markedCount: number }>> {
    return this.api.post<ApiResponse<{ leadId: number; markedCount: number }>>(
      `/web/lead-chatbot/${leadId}/mark-read`,
      conversationId ? { conversationId } : {}
    );
  }

  convertChatToLead(payload: {
    conversationId: number;
    leadId?: number | null;
    leadData?: {
      leadName?: string;
      email?: string | null;
      phone?: string;
      remarks?: string | null;
      assignedTo?: number | null;
      assignedToName?: string | null;
    };
  }): Observable<ApiResponse<{ contactId: number; leadId: number; conversationId: number }>> {
    return this.api.post<ApiResponse<{ contactId: number; leadId: number; conversationId: number }>>(
      '/web/lead-chatbot/convert',
      payload
    );
  }

  syncFacebook(): Observable<ApiResponse<{ synced: number; skipped?: boolean }>> {
    return this.api.post<ApiResponse<{ synced: number; skipped?: boolean }>>(
      '/web/lead-chatbot/sync-facebook',
      {}
    );
  }
}
