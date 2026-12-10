export interface LeadSource {
  sourceId: number;
  sourceName: string;
  sortOrder: number;
  isActive: boolean;
}

export interface SaveSourcePayload {
  sourceName: string;
  sortOrder?: number | null;
  isActive?: boolean;
}
