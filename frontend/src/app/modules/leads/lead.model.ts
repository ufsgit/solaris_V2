export type LeadStatus = string;

export type LeadPriority = string;

export interface CountryOption {
  name: string;
  phoneCode: string;
}

export interface Lead {
  id: number;
  leadCode: string;
  leadName: string;
  countryId?: number | null;
  countryCode: string;
  phone: string;
  phoneNumber: string;
  email: string;
  sourceId?: number | null;
  sourceName?: string;
  address: string;
  assignedToId?: number | null;
  assignedToName: string;
  assignedTo: string;
  userList: string;
  companyId?: number | null;
  companyName: string;
  branchId?: number | null;
  branchName: string;
  departmentId?: number | null;
  departmentName: string;
  enquiryForName: string;
  enquiryForId?: number | null;
  enquiryForItems?: Array<{ id: number; name: string }>;
  statusId?: number | null;
  statusName: LeadStatus;
  statusTypeId?: number | null;
  statusTypeName: string;
  priorityId?: number | null;
  priorityName: LeadPriority;
  priority: LeadPriority;
  color?: string;
  followUpDate: string;
  remarks?: string;
  lossReason: string;
  isFollow: boolean;
  dateAdded: string;
  createdAt?: string;
  updatedAt?: string;
  unreadCount?: number;
  latestConversationId?: number | null;
  latestChannel?: string | null;
  customFields?: Record<string, any>;
}

export interface LeadDocument {
  leadDocumentId: number;
  leadId: number;
  phone: string;
  documentTypeId: number;
  documentTypeName: string;
  documentName: string;
  documentPath: string;
  uploadedByUserId: number;
  uploadedByUserName: string;
  uploadedAt: string;
}

export interface DocumentTypeOption {
  id: number;
  name: string;
  categoryId?: number | null;
  categoryName?: string;
}
