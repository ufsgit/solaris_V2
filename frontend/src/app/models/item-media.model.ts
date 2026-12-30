export type ItemMediaType = 'image' | 'doc';

export interface ItemMedia {
  id: number;
  itemId: number;
  itemName?: string;
  itemSku?: string;
  mediaType: ItemMediaType;
  fileUrl: string;
  isPrimary: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveItemMediaPayload {
  itemId: number;
  mediaType: ItemMediaType;
  fileUrl: string;
  isPrimary?: boolean;
  sortOrder?: number;
  isActive?: boolean;
}
