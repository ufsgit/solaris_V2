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
  statusName: LeadStatus;
  statusTypeName: string;
  priorityName: LeadPriority;
  priority: LeadPriority;
  followUpDate: string;
  lossReason: string;
  isFollow: boolean;
  dateAdded: string;
  createdAt?: string;
  updatedAt?: string;
}
