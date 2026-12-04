export interface StatusItem {
  statusId: number;
  statusName: string;
  isFollow: boolean;
  color: string;
  sequence: number;
  isTransfer: boolean;
  transDepartmentId: number | null;
  transDepartmentName: string;
  statusTypeId: number | null;
  statusTypeName: string;
  viewInId: number;
  viewInName: string;
  isActive: boolean;
  isDeleted: boolean;
}

export interface StatusLookupOption {
  id: number;
  name: string;
}

export interface StatusLookups {
  statusTypes: StatusLookupOption[];
  viewTypes: StatusLookupOption[];
  departments: StatusLookupOption[];
}

export interface SaveStatusPayload {
  statusName: string;
  isFollow: boolean;
  color: string;
  sequence: number;
  isTransfer: boolean;
  transDepartmentId: number | null;
  statusTypeId: number | null;
  viewInId: number;
  isActive: boolean;
}
