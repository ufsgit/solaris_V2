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
  countryCode: string;
  phone: string;
  phoneNumber: string;
  email: string;
  address: string;
  assignedToName: string;
  assignedTo: string;
  userList: string;
  companyName: string;
  branchName: string;
  departmentName: string;
  enquiryForName: string;
  enquiryFor: string;
  statusId?: number;
  statusName: LeadStatus;
  statusTypeId?: number;
  statusTypeName: string;
  priorityId?: number;
  priorityName: LeadPriority;
  priority: LeadPriority;
  color?: string;
  followUpDate: string;
  lossReason: string;
  isFollow: boolean;
  dateAdded: string;
  createdAt?: string;
  updatedAt?: string;
  unreadCount?: number;
  latestConversationId?: number | null;
  latestChannel?: string | null;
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
