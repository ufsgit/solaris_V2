export interface CustomFieldSection {
  sectionId: number;
  sectionName: string;
  sortOrder: number;
  isActive: boolean;
}

export interface CustomFieldOption {
  optionId: number;
  fieldId: number;
  optionLabel: string;
  sortOrder: number;
}

export type CustomFieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'textarea'
  | 'dropdown'
  | 'multiselect'
  | 'checkbox'
  | 'radio';

export interface CustomField {
  fieldId: number;
  fieldName: string;
  fieldLabel: string;
  fieldType: CustomFieldType | string;
  sectionId: number;
  sectionName?: string;
  sortOrder: number;
  isRequired: boolean;
  isDuplicateCheck: boolean;
  isIndexed: boolean;
  showInLead: boolean;
  isActive: boolean;
  optionsCsv?: string;
  options?: CustomFieldOption[];
}

export interface SaveSectionPayload {
  sectionName: string;
  sortOrder?: number | null;
  isActive: boolean;
}

export interface SaveFieldPayload {
  fieldName: string;
  fieldLabel: string;
  fieldType: CustomFieldType | string;
  sectionId: number;
  sortOrder: number;
  isRequired: boolean;
  isDuplicateCheck: boolean;
  isIndexed: boolean;
  showInLead: boolean;
  isActive: boolean;
  optionsCsv?: string;
  options?: { optionId?: number | null; optionLabel: string; sortOrder: number }[];
}

export interface SaveOptionPayload {
  fieldId: number;
  optionLabel: string;
  sortOrder: number;
}

