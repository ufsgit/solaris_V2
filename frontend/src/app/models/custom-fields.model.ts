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
  | 'select'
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
  isActive: boolean;
  optionsCsv?: string;
}

export interface SaveOptionPayload {
  fieldId: number;
  optionLabel: string;
  sortOrder: number;
}

