export interface BranchCompanyOption {
  id: number;
  name: string;
}

export interface ManagedBranch {
  id: number;
  branchName: string;
  companyId: number;
  companyName: string;
  address: string;
  phone: string;
  pincode: string;
  email: string;
  contactPerson: string;
  gstNo: string;
  panCardNo: string;
  bankName: string;
  bankHolderName: string;
  bankAccountNo: string;
  ifscCode: string;
  bankBranch: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BranchSavePayload {
  branchName: string;
  companyId: number;
  companyName?: string;
  address?: string;
  phone?: string;
  pincode?: string;
  email?: string;
  contactPerson?: string;
  gstNo?: string;
  panCardNo?: string;
  bankName?: string;
  bankHolderName?: string;
  bankAccountNo?: string;
  ifscCode?: string;
  bankBranch?: string;
  isActive?: boolean;
}
