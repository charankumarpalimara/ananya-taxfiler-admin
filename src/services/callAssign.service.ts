import { API_BASE_URL } from './api.config';
import { AuthService } from './auth.service';

export interface CallSheetRecord {
  id: string;
  name: string;
  fileName?: string;
  totalRows: number;
  duplicateRows: number;
  usableLeads: number;
  assignedCount: number;
  remainingPool: number;
  completedCount: number;
  interestedCount?: number;
  status: 'Active' | 'Completed';
  uploadedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CallLeadRecord {
  id: string;
  sheetId: string;
  sheetName: string;
  name: string;
  phone: string;
  email?: string;
  location?: string;
  assignedTo?: string | null;
  assignedToName?: string;
  assignedAt?: string | null;
  status: string;
  followUpDate?: string | null;
  note?: string;
  callDurationSec?: number;
  lastCalledAt?: string | null;
  createdAt: string;
}

export interface CallLogRecord {
  id: string;
  leadId: string;
  sheetId: string;
  sheetName: string;
  empId: string;
  empName: string;
  leadName: string;
  phone: string;
  fromStatus: string;
  toStatus: string;
  followUpDate?: string | null;
  durationSec: number;
  note?: string;
  createdAt: string;
}

export interface CallStatsSummary {
  totalSheets: number;
  totalLeads: number;
  assignedLeads: number;
  remainingPool: number;
  calledLeads: number;
  interestedLeads: number;
  totalLogs: number;
}

export interface EmployeeSummaryRecord {
  empId: string;
  empName: string;
  email: string;
  totalAssigned: number;
  uncalledCount: number;
  followedUpCount: number;
  interestedCount: number;
  lastAssignedAt: string | null;
}

export interface CallStatusRecord {
  id: string;
  name: string;
  type: 'Active' | 'Follow Up' | 'Final';
  color: string;
  needsDate: boolean;
  needsNote: boolean;
  hideToday: boolean;
  isActive: boolean;
  order: number;
  createdAt?: string;
}

const getHeaders = (json = false): Record<string, string> => {
  const token = AuthService.getToken();
  return {
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const CALL_STATUS_OPTIONS = [
  'Not Called',
  'Connected',
  'Follow Up',
  'Interested',
  'Callback',
  'No Answer',
  'Not Interested',
  'Converted',
] as const;

export class CallAssignService {
  public static async getStats(): Promise<CallStatsSummary> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/stats`, {
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to load call stats');
    }
    return json.data;
  }

  public static async getSheets(): Promise<CallSheetRecord[]> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/sheets`, {
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to load call sheets');
    }
    return json.data || [];
  }

  public static async createSheet(payload: {
    name: string;
    fileName?: string;
    leads: Array<{ name: string; phone: string; email?: string; location?: string }>;
  }): Promise<CallSheetRecord> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/sheets`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to upload sheet');
    }
    return json.data;
  }

  public static async uploadSheetFile(payload: {
    name: string;
    file?: File | null;
    csvText?: string;
  }): Promise<CallSheetRecord> {
    const formData = new FormData();
    formData.append('name', payload.name);
    if (payload.file) {
      formData.append('file', payload.file);
    } else if (payload.csvText) {
      formData.append('csvText', payload.csvText);
    }

    const token = AuthService.getToken();
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/sheets/upload`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || json?.error || 'Failed to upload sheet');
    }
    return json.data;
  }

  public static async appendSheetChunk(
    sheetId: string,
    leads: Array<{ name: string; phone: string; email?: string; location?: string }>
  ): Promise<{ added: number; duplicates: number; totalUsable: number }> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/sheets/${sheetId}/chunk`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ leads }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to upload sheet chunk');
    }
    return json.data;
  }

  public static async getSheetDetails(
    sheetId: string,
    params?: { status?: string; assignedTo?: string; search?: string }
  ): Promise<{ sheet: CallSheetRecord; leads: CallLeadRecord[] }> {
    const sp = new URLSearchParams();
    if (params?.status) sp.append('status', params.status);
    if (params?.assignedTo) sp.append('assignedTo', params.assignedTo);
    if (params?.search) sp.append('search', params.search);
    const qs = sp.toString();
    const res = await fetch(
      `${API_BASE_URL}/admin/telecrm/sheets/${sheetId}${qs ? `?${qs}` : ''}`,
      { headers: getHeaders() }
    );
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to load sheet details');
    }
    return json.data;
  }

  public static async deleteSheet(
    sheetId: string,
    mode: 'all' | 'unassigned_only' = 'all'
  ): Promise<void> {
    const res = await fetch(
      `${API_BASE_URL}/admin/telecrm/sheets/${sheetId}?mode=${mode}`,
      { method: 'DELETE', headers: getHeaders() }
    );
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to delete sheet');
    }
  }

  public static async splitLeads(payload: {
    sheetId: string;
    allocations: Array<{ empId: string; count: number }>;
  }): Promise<{
    totalAssigned: number;
    remainingPool: number;
    summary: Array<{ empId: string; empName: string; assigned: number }>;
  }> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/split`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to assign leads');
    }
    return json.data;
  }

  public static async retrieveLeads(payload: {
    empId?: string;
    sheetId?: string;
    count?: number;
  }): Promise<{ retrievedCount: number }> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/retrieve`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to retrieve leads');
    }
    return json.data;
  }

  public static async reassignLeads(payload: {
    leadIds?: string[];
    fromEmpId?: string;
    toEmpId: string;
    sheetId?: string;
    count?: number;
  }): Promise<{ reassignedCount: number; toEmpId: string; toEmpName: string }> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/reassign`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to reassign leads');
    }
    return json.data;
  }

  public static async getEmployeeSummaryPaginated(params?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: EmployeeSummaryRecord[];
    totals: { employees: number; assigned: number; uncalled: number; followedUp: number };
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const sp = new URLSearchParams();
    if (params?.search) sp.append('search', params.search);
    sp.append('page', String(params?.page || 1));
    sp.append('limit', String(params?.limit || 10));

    const res = await fetch(`${API_BASE_URL}/admin/telecrm/employee-summary?${sp.toString()}`, {
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to load employee summary');
    }
    const data: EmployeeSummaryRecord[] = json.data || [];
    const total = json.pagination?.total ?? data.length;
    const limit = json.pagination?.limit ?? (params?.limit || 10);
    return {
      data,
      totals: json.totals || {
        employees: total,
        assigned: data.reduce((s, r) => s + r.totalAssigned, 0),
        uncalled: data.reduce((s, r) => s + r.uncalledCount, 0),
        followedUp: data.reduce((s, r) => s + r.followedUpCount, 0),
      },
      pagination: {
        page: json.pagination?.page ?? (params?.page || 1),
        limit,
        total,
        totalPages: json.pagination?.totalPages ?? (Math.ceil(total / limit) || 1),
      },
    };
  }

  public static async getEmployeeSummary(): Promise<EmployeeSummaryRecord[]> {
    const res = await this.getEmployeeSummaryPaginated({ page: 1, limit: 200 });
    return res.data;
  }

  public static async getMyCalls(params?: {
    empId?: string;
    status?: string;
  }): Promise<CallLeadRecord[]> {
    const sp = new URLSearchParams();
    if (params?.empId) sp.append('empId', params.empId);
    if (params?.status) sp.append('status', params.status);
    const qs = sp.toString();
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/my-calls${qs ? `?${qs}` : ''}`, {
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to load calls');
    }
    return json.data || [];
  }

  public static async completeCall(payload: {
    leadId: string;
    newStatus: string;
    followUpDate?: string | null;
    note?: string;
    durationSec: number;
  }): Promise<{ lead: CallLeadRecord; log: CallLogRecord }> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/calls/complete`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to save call');
    }
    return json.data;
  }

  public static async getCallLogs(params?: {
    empId?: string;
    status?: string;
    search?: string;
  }): Promise<CallLogRecord[]> {
    const sp = new URLSearchParams();
    if (params?.empId) sp.append('empId', params.empId);
    if (params?.status) sp.append('status', params.status);
    if (params?.search) sp.append('search', params.search);
    const qs = sp.toString();
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/call-logs${qs ? `?${qs}` : ''}`, {
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to load call logs');
    }
    return json.data || [];
  }

  public static async getStatusesPaginated(params?: {
    type?: string;
    isActive?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: CallStatusRecord[];
    count: number;
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const sp = new URLSearchParams();
    if (params?.type && params.type !== 'All') sp.append('type', params.type);
    if (params?.isActive && params.isActive !== 'All') sp.append('isActive', params.isActive);
    if (params?.search) sp.append('search', params.search);
    sp.append('page', String(params?.page || 1));
    sp.append('limit', String(params?.limit || 20));

    const res = await fetch(`${API_BASE_URL}/admin/telecrm/statuses?${sp.toString()}`, {
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to load call statuses');
    }
    const data: CallStatusRecord[] = json.data || [];
    const total = json.pagination?.total ?? json.count ?? data.length;
    const limit = json.pagination?.limit ?? (params?.limit || 20);
    return {
      data,
      count: json.count ?? data.length,
      pagination: {
        page: json.pagination?.page ?? (params?.page || 1),
        limit,
        total,
        totalPages: json.pagination?.totalPages ?? (Math.ceil(total / limit) || 1),
      },
    };
  }

  public static async getStatuses(): Promise<CallStatusRecord[]> {
    const res = await this.getStatusesPaginated({ page: 1, limit: 100 });
    return res.data;
  }

  public static async createStatus(
    payload: Omit<CallStatusRecord, 'id' | 'order' | 'createdAt'>
  ): Promise<CallStatusRecord> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/statuses`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to create call status');
    }
    return json.data;
  }

  public static async updateStatus(
    id: string,
    payload: Partial<CallStatusRecord>
  ): Promise<CallStatusRecord> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/statuses/${id}`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to update call status');
    }
    return json.data;
  }

  public static async toggleStatus(id: string): Promise<CallStatusRecord> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/statuses/${id}/toggle`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to toggle call status');
    }
    return json.data;
  }

  public static async deleteStatus(id: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/admin/telecrm/statuses/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to delete call status');
    }
  }
}
