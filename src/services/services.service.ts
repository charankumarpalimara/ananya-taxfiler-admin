import { API_BASE_URL } from './api.config';
import { AuthService } from './auth.service';

export interface SubServiceRecord {
  title: string;
  formCode?: string;
}

export interface ServiceRecord {
  id: string;
  category: 'tax' | 'bookkeeping' | 'advisory' | 'forms';
  title: string;
  badge: string;
  shortDesc: string;
  active: boolean;
  subServices: SubServiceRecord[];
  createdAt?: string;
}

const getHeaders = (json = false): Record<string, string> => {
  const token = AuthService.getToken();
  return {
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export class ServicesService {
  public static async getServices(): Promise<ServiceRecord[]> {
    const res = await fetch(`${API_BASE_URL}/admin/services`, { headers: getHeaders() });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to load services');
    }
    return json.data || [];
  }

  public static async createService(
    payload: Omit<ServiceRecord, 'id' | 'createdAt'>
  ): Promise<ServiceRecord> {
    const res = await fetch(`${API_BASE_URL}/admin/services`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to create service');
    }
    return json.data;
  }

  public static async updateService(
    id: string,
    payload: Partial<ServiceRecord>
  ): Promise<ServiceRecord> {
    const res = await fetch(`${API_BASE_URL}/admin/services/${id}`, {
      method: 'PATCH',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to update service');
    }
    return json.data;
  }

  public static async deleteService(id: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/admin/services/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.message || 'Failed to delete service');
    }
  }
}
