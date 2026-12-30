export interface JobCardPhoto {
  id: number;
  jobCardId: number;
  jobCardNo?: string;
  photoUrl: string;
  uploadedAt?: string | null;
  uploadedAtDisplay?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveJobCardPhotoPayload {
  jobCardId: number;
  photoUrl: string;
  uploadedAt?: string | null;
  isActive?: boolean;
}
