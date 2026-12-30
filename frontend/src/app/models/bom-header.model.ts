export interface BomHeader {
  id: number;
  companyId: number;
  finishedItemId: number;
  bomName: string;
  version: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveBomHeaderPayload {
  companyId: number;
  finishedItemId: number;
  bomName: string;
  version: string;
  isActive: boolean;
}
