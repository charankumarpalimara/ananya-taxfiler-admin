import { API_BASE_URL } from './api.config';
import { AuthService } from './auth.service';
import { Submission, Registration, UserDocument } from '@/types';

export interface DashboardKpis {
  totalSubmissions: number;
  newSubmissions: number;
  scheduledConsultations: number;
  totalRegistrations: number;
  totalDocuments: number;
  totalClients: number;
  totalStaff: number;
}

export interface DashboardCallSummary {
  totalSheets: number;
  totalLeads: number;
  assignedLeads: number;
  remainingPool: number;
  calledLeads: number;
  interestedLeads: number;
  totalLogs: number;
}

export interface AdminDashboardResponse {
  kpis: DashboardKpis;
  callSummary: DashboardCallSummary;
  submissions: Submission[];
  registrations: Registration[];
  documents: UserDocument[];
  recent: {
    submissions: Submission[];
    registrations: Registration[];
    documents: UserDocument[];
  };
  generatedAt: string;
}

export class DashboardService {
  public static async getDashboard(params?: {
    duration?: 'all' | '7d' | '30d' | '6m' | 'custom';
    startDate?: string;
    endDate?: string;
  }): Promise<AdminDashboardResponse> {
    const sp = new URLSearchParams();
    if (params?.duration) sp.append('duration', params.duration);
    if (params?.startDate) sp.append('startDate', params.startDate);
    if (params?.endDate) sp.append('endDate', params.endDate);

    const token = AuthService.getToken();
    const res = await fetch(`${API_BASE_URL}/admin/dashboard?${sp.toString()}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to load dashboard data');
    }
    return json.data;
  }
}
