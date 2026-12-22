export interface PurchaseReturn {
  id: number;
  companyId: number;
  purchaseInvoiceId: number;
  debitNoteNo: string;
  returnDate: string;
  returnDateDisplay: string;
  totalAmount: string;
  reason: string;
}

export interface SavePurchaseReturnPayload {
  companyId: number;
  purchaseInvoiceId: number;
  debitNoteNo: string;
  returnDate: string;
  totalAmount: number;
  reason: string;
}
