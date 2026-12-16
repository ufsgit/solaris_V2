export interface Campaign {
  campaignId: number;
  campaignName: string;
  sourceId: number | null;
  sourceName: string;
  statusId?: number | null;
  statusName?: string;
  priorityId?: number | null;
  priorityName?: string;
  enquiryForId?: number | null;
  enquiryForName?: string;
  companyId?: number | null;
  companyName?: string;
  branchId: number | null;
  branchName: string;
  departmentId: number | null;
  departmentName: string;
  userId: number | null;
  userName: string;
  useRoundRobin: boolean;
  isActive: boolean;
}

export interface SaveCampaignPayload {
  campaignName: string;
  sourceId?: number | null;
  sourceName?: string | null;
  statusId?: number | null;
  statusName?: string | null;
  priorityId?: number | null;
  priorityName?: string | null;
  enquiryForId?: number | null;
  enquiryForName?: string | null;
  companyId?: number | null;
  companyName?: string | null;
  branchId?: number | null;
  branchName?: string | null;
  departmentId?: number | null;
  departmentName?: string | null;
  userId?: number | null;
  userName?: string | null;
  isActive?: boolean;
}
