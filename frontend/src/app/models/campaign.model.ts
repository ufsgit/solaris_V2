export interface Campaign {
  campaignId: number;
  campaignName: string;
  sourceId: number | null;
  sourceName: string;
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
  branchId?: number | null;
  branchName?: string | null;
  departmentId?: number | null;
  departmentName?: string | null;
  userId?: number | null;
  userName?: string | null;
  isActive?: boolean;
}
