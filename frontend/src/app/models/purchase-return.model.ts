export interface PurchaseReturn {
  id: number;
  companyId: number;
  companyName?: string | null;
  purchaseInvoiceId: number;
  invoiceNo?: string | null;
  debitNoteNo: string;
  returnDate: string;
  returnDateDisplay: string;
  totalAmount: string;
  reason: string;
}

export interface SavePurchaseReturnPayload {
  companyId: number;
  companyName?: string | null;
  purchaseInvoiceId: number;
  invoiceNo?: string | null;
  debitNoteNo: string;
  returnDate: string;
  totalAmount: number;
  reason: string;
}
