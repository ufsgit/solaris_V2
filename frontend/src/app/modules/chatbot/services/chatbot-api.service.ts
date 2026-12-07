import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../services/api.service';
import {
  AgentUser,
  ApiResponse,
  ChatMessage,
  Chatbot,
  ChatbotAnalytics,
  ChatbotPayload,
  ContactDetail,
  ConversationStatus,
  ConversationSummary,
  ConversationThreadResponse,
  SocialAccount,
  SocialAccountPayload,
  TestBotResponse,
  WebsiteWidget,
  WebsiteWidgetPayload,
} from './chatbot.models';

@Injectable({ providedIn: 'root' })
export class ChatbotApiService {
  private readonly api = inject(ApiService);

  getBackendOrigin(): string {
    return this.api.getApiOrigin();
  }

  // --- Chatbots (Web Module) ---
  listChatbots(filters?: { channel?: string; isActive?: string }): Observable<ApiResponse<Chatbot[]>> {
    const params: Record<string, string> = {};
    if (filters?.channel) params['channel'] = filters.channel;
    if (filters?.isActive) params['isActive'] = filters.isActive;
    return this.api.get<ApiResponse<Chatbot[]>>('/web/chatbots', params);
  }

  getChatbot(id: number): Observable<ApiResponse<Chatbot>> {
    return this.api.get<ApiResponse<Chatbot>>(`/web/chatbots/${id}`);
  }

  createChatbot(payload: ChatbotPayload): Observable<ApiResponse<Chatbot>> {
    return this.api.post<ApiResponse<Chatbot>>('/web/chatbots', payload);
  }

  updateChatbot(id: number, payload: ChatbotPayload): Observable<ApiResponse<Chatbot>> {
    return this.api.put<ApiResponse<Chatbot>>(`/web/chatbots/${id}`, payload);
  }

  toggleChatbotStatus(id: number, isActive: boolean): Observable<ApiResponse<Chatbot>> {
    return this.api.patch<ApiResponse<Chatbot>>(`/web/chatbots/${id}/status`, { isActive });
  }

  deleteChatbot(id: number): Observable<ApiResponse<unknown>> {
    return this.api.delete<ApiResponse<unknown>>(`/web/chatbots/${id}`);
  }

  testChatbot(
    id: number,
    payload: { message: string; currentNodeId?: string | null; sessionData?: Record<string, unknown> }
  ): Observable<ApiResponse<TestBotResponse>> {
    return this.api.post<ApiResponse<TestBotResponse>>(`/web/chatbots/${id}/test`, payload);
  }

  getChatbotAnalytics(id: number): Observable<ApiResponse<ChatbotAnalytics>> {
    return this.api.get<ApiResponse<ChatbotAnalytics>>(`/web/analytics/chatbots/${id}`);
  }

  // --- Social Accounts (Web Module) ---
  listSocialAccounts(platform?: string): Observable<ApiResponse<SocialAccount[]>> {
    const params: Record<string, string> = {};
    if (platform) params['platform'] = platform;
    return this.api.get<ApiResponse<SocialAccount[]>>('/web/social-accounts', params);
  }

  createSocialAccount(payload: SocialAccountPayload): Observable<ApiResponse<SocialAccount>> {
    return this.api.post<ApiResponse<SocialAccount>>('/web/social-accounts', payload);
  }

  updateSocialAccount(
    id: number,
    payload: SocialAccountPayload
  ): Observable<ApiResponse<SocialAccount>> {
    return this.api.put<ApiResponse<SocialAccount>>(`/web/social-accounts/${id}`, payload);
  }

  deleteSocialAccount(id: number): Observable<ApiResponse<unknown>> {
    return this.api.delete<ApiResponse<unknown>>(`/web/social-accounts/${id}`);
  }

  // --- Website Widgets (Web Module) ---
  listWidgets(): Observable<ApiResponse<WebsiteWidget[]>> {
    return this.api.get<ApiResponse<WebsiteWidget[]>>('/web/widget');
  }

  createWidget(payload: WebsiteWidgetPayload): Observable<ApiResponse<WebsiteWidget>> {
    return this.api.post<ApiResponse<WebsiteWidget>>('/web/widget', payload);
  }

  updateWidget(id: number, payload: WebsiteWidgetPayload): Observable<ApiResponse<WebsiteWidget>> {
    return this.api.put<ApiResponse<WebsiteWidget>>(`/web/widget/${id}`, payload);
  }

  deleteWidget(id: number): Observable<ApiResponse<unknown>> {
    return this.api.delete<ApiResponse<unknown>>(`/web/widget/${id}`);
  }

  // --- Agent Inbox (Web Module) ---
  listConversations(filters?: {
    status?: string;
    assigned?: string;
    channel?: string;
    search?: string;
  }): Observable<ApiResponse<ConversationSummary[]>> {
    const params: Record<string, string> = {};
    if (filters?.status && filters.status !== 'all') params['status'] = filters.status;
    if (filters?.assigned && filters.assigned !== 'all') params['assigned'] = filters.assigned;
    if (filters?.channel && filters.channel !== 'all') params['channel'] = filters.channel;
    if (filters?.search?.trim()) params['search'] = filters.search.trim();
    return this.api.get<ApiResponse<ConversationSummary[]>>('/web/conversations', params);
  }

  getConversationMessages(conversationId: number): Observable<ApiResponse<ConversationThreadResponse>> {
    return this.api.get<ApiResponse<ConversationThreadResponse>>(
      `/web/conversations/${conversationId}/messages`
    );
  }

  sendAgentMessage(
    conversationId: number,
    payload: { content?: string; messageType?: string; file?: File | null }
  ): Observable<ApiResponse<ChatMessage>> {
    if (payload.file) {
      const formData = new FormData();
      if (payload.content) formData.append('content', payload.content);
      if (payload.messageType) formData.append('messageType', payload.messageType);
      formData.append('file', payload.file);
      return this.api.post<ApiResponse<ChatMessage>>(
        `/web/conversations/${conversationId}/messages`,
        formData
      );
    }

    return this.api.post<ApiResponse<ChatMessage>>(`/web/conversations/${conversationId}/messages`, {
      content: payload.content || '',
      messageType: payload.messageType || 'text',
    });
  }

  updateConversation(
    conversationId: number,
    payload: { status?: ConversationStatus; assignedTo?: number | null; markRead?: boolean }
  ): Observable<ApiResponse<ConversationThreadResponse['conversation']>> {
    return this.api.put<ApiResponse<ConversationThreadResponse['conversation']>>(
      `/web/conversations/${conversationId}`,
      payload
    );
  }

  updateContact(
    conversationId: number,
    payload: { name?: string; email?: string | null; tags?: string[]; optedIn?: boolean }
  ): Observable<ApiResponse<ContactDetail>> {
    return this.api.put<ApiResponse<ContactDetail>>(
      `/web/conversations/${conversationId}/contact`,
      payload
    );
  }

  convertContactToLead(
    conversationId: number,
    leadId?: number | null
  ): Observable<ApiResponse<{ contactId: number; leadId: number }>> {
    return this.api.post<ApiResponse<{ contactId: number; leadId: number }>>(
      `/web/conversations/${conversationId}/convert-lead`,
      leadId ? { leadId } : {}
    );
  }

  listAgents(): Observable<ApiResponse<AgentUser[]>> {
    return this.api.get<ApiResponse<AgentUser[]>>('/web/users', { role: 'agent' });
  }
}
