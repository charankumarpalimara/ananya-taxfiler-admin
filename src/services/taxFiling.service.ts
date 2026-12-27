import { API_BASE_URL } from './api.config';
import { AuthService } from './auth.service';

export interface TaxFilingRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  taxYear: number;
  grossIncome: number;
  deductions: number;
  taxableIncome: number;
  taxLiability: number;
  refundAmount: number;
  amountPayable: number;
  isRefundEligible: boolean;
  phase1Completed: boolean;
  phase1SummarySent: boolean;
  phase1ClientApproved: boolean;
  phase2Completed: boolean;
  phase2FinalSent: boolean;
  phase2ClientApproved: boolean;
  isLocked: boolean;
  totalPayAmount: number;
  feePayable: number;
  discount: number;
  status:
    | 'PREPARATION_PHASE1'
    | 'REVIEW_PENDING'
    | 'PREPARATION_PHASE2'
    | 'FILING_READY'
    | 'FILED';
  filingType: 'E_FILING' | 'PAPER_FILING' | null;
  confirmationNumber?: string;
  acceptanceStatus?: 'PENDING' | 'ACCEPTED' | 'REJECTED' | null;
  submissionDate?: string | null;
  acceptanceDate?: string | null;
  rejectionReason?: string;
  paperFilingConfirmed?: boolean;
  paperFilingConfirmedAt?: string | null;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

const getHeaders = () => {
  const token = AuthService.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export class TaxFilingService {
  public static async getAll(): Promise<TaxFilingRecord[]> {
    const res = await fetch(`${API_BASE_URL}/admin/tax-filings`, {
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to fetch tax filings');
    }
    return json.data || [];
  }

  public static async create(payload: Partial<TaxFilingRecord>): Promise<TaxFilingRecord> {
    const res = await fetch(`${API_BASE_URL}/admin/tax-filings`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to create tax filing');
    }
    return json.data;
  }

  public static async update(
    id: string,
    payload: Partial<TaxFilingRecord>
  ): Promise<TaxFilingRecord> {
    const res = await fetch(`${API_BASE_URL}/admin/tax-filings/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to update tax filing');
    }
    return json.data;
  }

  public static async remove(id: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/admin/tax-filings/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to delete tax filing');
    }
  }
}
