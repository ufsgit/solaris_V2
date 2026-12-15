export type ChatChannel = 'whatsapp' | 'facebook' | 'instagram' | 'website';
export type SocialPlatform = 'whatsapp' | 'facebook' | 'instagram';
export type FlowNodeType = 'message' | 'interactive' | 'collect_input' | 'condition' | 'transfer' | 'end';
export type ConversationStatus = 'open' | 'pending' | 'resolved';
export type MessageDirection = 'inbound' | 'outbound';
export type MessageSenderType = 'customer' | 'bot' | 'agent';
export type MessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'document'
  | 'template'
  | 'interactive'
  | 'location'
  | 'audio'
  | 'voice'
  | 'sticker';

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  warnings?: string[];
  deliveryWarning?: string | null;
}

export interface FlowButton {
  id?: string;
  title: string;
  next?: string | null;
}

export interface ConditionRule {
  match: string;
  next?: string | null;
}

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  content: string;
  next?: string | null;
  buttons?: FlowButton[];
  rules?: ConditionRule[];
  default?: string | null;
  variable?: string | null;
}

export interface FlowGraph {
  nodes: FlowNode[];
  edges: unknown[];
}

export interface Chatbot {
  chatbotId: number;
  companyId: number;
  name: string;
  channel: ChatChannel;
  triggerKeywords: string[];
  flow?: FlowGraph;
  isActive: boolean;
  isWelcome: boolean;
  activeSessions?: number;
  createdByUserId?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChatbotPayload {
  name?: string;
  channel?: ChatChannel;
  triggerKeywords?: string[] | string;
  flow?: FlowGraph;
  isActive?: boolean;
  isWelcome?: boolean;
}

export interface TestBotResponse {
  chatbotId: number;
  chatbotName: string;
  channel: ChatChannel;
  reply: string;
  buttons: FlowButton[];
  nextNodeId: string | null;
  sessionData: Record<string, unknown>;
  action: string;
  deleteSession: boolean;
}

export interface ChatbotAnalytics {
  chatbotId: number;
  name: string;
  channel: ChatChannel;
  activeSessions: number;
  dropOffByNode: Array<{
    nodeId: string;
    nodeType: string;
    nodeContentPreview: string;
    sessionCount: number;
    latestActivity: string;
  }>;
}

export interface SocialAccount {
  socialAccountId: number;
  companyId: number;
  campaignId?: number | null;
  campaignName?: string | null;
  platform: SocialPlatform;
  accountName: string;
  phoneNumber?: string | null;
  phoneId?: string | null;
  accountId?: string | null;
  verifyToken?: string | null;
  wabaId?: string | null;
  appId?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SocialAccountPayload {
  campaignId: number;
  platform: SocialPlatform;
  accountName: string;
  phoneNumber?: string;
  phoneId?: string;
  accountId?: string;
  token?: string;
  verifyToken?: string;
  wabaId?: string;
  appId?: string;
  isActive?: boolean;
}

export interface WebsiteWidget {
  widgetId: number;
  companyId: number;
  chatbotId: number;
  chatbotName: string;
  widgetName: string;
  welcomeMessage: string;
  brandColor: string;
  position: 'bottom-right' | 'bottom-left';
  allowedDomains: string[];
  widgetToken: string;
  embedUrl: string;
  embedScript: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface WebsiteWidgetPayload {
  chatbotId: number;
  widgetName: string;
  welcomeMessage?: string;
  brandColor?: string;
  position?: 'bottom-right' | 'bottom-left';
  allowedDomains?: string[] | string;
  isActive?: boolean;
}

export interface ConversationSummary {
  conversationId: number;
  companyId: number;
  contactId: number;
  contactName: string;
  contactPhone: string;
  contactEmail?: string | null;
  leadId?: number | null;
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

export interface ContactDetail {
  contactId: number;
  name: string;
  phone: string;
  email?: string | null;
  tags: string[];
  optedIn: boolean;
  optInSource: string;
  leadId?: number | null;
}

export interface ChatMessage {
  messageId: number;
  conversationId: number;
  direction: MessageDirection;
  senderType: MessageSenderType;
  sentBy: number | null;
  sentByName?: string | null;
  content: string;
  mediaUrl?: string | null;
  messageType: MessageType;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  waMessageId?: string | null;
  metadata?: {
    buttons?: FlowButton[];
    location?: { latitude?: number; longitude?: number; name?: string; address?: string };
    [key: string]: unknown;
  } | null;
  sentAt: string;
}

export interface ConversationThreadResponse {
  conversation: {
    conversationId: number;
    channel: ChatChannel;
    status: ConversationStatus;
    assignedTo: number | null;
    assignedToName: string | null;
    unreadCount: number;
    lastInboundAt: string | null;
    lastMessageAt: string;
    isWindowOpen: boolean;
  };
  contact: ContactDetail;
  messages: ChatMessage[];
}

export interface AgentUser {
  userId: number;
  userName: string;
  username: string;
  email?: string | null;
  role: string;
}

export interface SocketMessageEvent {
  conversationId: number;
  messageId: number | null;
  direction: MessageDirection;
  senderType: MessageSenderType;
  sentBy?: number | null;
  content: string;
  mediaUrl?: string | null;
  messageType: MessageType;
  status?: 'sent' | 'delivered' | 'read' | 'failed';
  metadata?: ChatMessage['metadata'];
  channel: ChatChannel;
  leadId?: number;
  isNewLead?: boolean;
  contactId?: number;
  contactName?: string;
  sentAt: string;
}

export interface SocketConversationEvent {
  conversationId: number;
  leadId?: number;
  status?: ConversationStatus;
  assignedTo?: number | null;
  assignedToName?: string | null;
  unreadCount?: number;
  channel?: ChatChannel;
  lastMessagePreview?: string;
  lastMessageAt?: string;
  transferredToHuman?: boolean;
}

export interface SocketLeadCreatedEvent {
  leadId: number;
  leadName: string;
  phone: string;
  channel: ChatChannel;
  conversationId: number;
  assignedTo?: number | null;
  createdAt?: string;
}
