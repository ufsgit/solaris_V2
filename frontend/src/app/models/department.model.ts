export interface DepartmentItem {
  departmentId: number;
  departmentName: string;
  companyId: number;
  companyName: string;
  branchId: number;
  branchName: string;
  description: string;
  isActive: boolean;
  isDeleted: boolean;
}

export interface BranchOption {
  branchId: number;
  branchName: string;
  companyId: number;
  companyName: string;
}

export interface SaveDepartmentPayload {
  branchId: number | null;
  departmentName: string;
  description: string;
}

export interface EnquiryForOption {
  id: number;
  name: string;
}

export interface CustomFieldOption {
  id: number;
  fieldName: string;
  fieldLabel: string;
  fieldType: string;
}

export interface DepartmentCustomFieldSelection {
  efId: number;
  fieldId: number;
}

export interface DepartmentCustomFieldsData {
  department: DepartmentItem;
  enquiryFors: EnquiryForOption[];
  availableFields: CustomFieldOption[];
  selections: DepartmentCustomFieldSelection[];
}
