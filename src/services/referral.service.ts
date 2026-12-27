import { API_BASE_URL } from './api.config';
import { AuthService } from './auth.service';

export interface AdminReferralItem {
  id: string;
  referredName: string;
  referredEmail: string;
  status: string;
  referralStatus: 'pending' | 'completed' | 'active';
  joinedDate?: string;
  rewardAmount: number;
  rewardStatus: 'pending' | 'paid';
  referralCodeUsed?: string;
  referrer: {
    id: string;
    fullName: string;
    email: string;
    phone?: string;
    referralCode?: string;
  } | null;
}

const getHeaders = () => {
  const token = AuthService.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export class ReferralAdminService {
  public static async getAll(): Promise<AdminReferralItem[]> {
    const res = await fetch(`${API_BASE_URL}/admin/referrals`, {
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to fetch referrals');
    }
    return json.data || [];
  }

  public static async updateStatus(
    id: string,
    payload: {
      referralStatus?: 'pending' | 'completed' | 'active';
      rewardStatus?: 'pending' | 'paid';
      rewardAmount?: number;
    }
  ): Promise<AdminReferralItem> {
    const res = await fetch(`${API_BASE_URL}/admin/referrals/${id}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to update referral');
    }
    return json.data;
  }
}
