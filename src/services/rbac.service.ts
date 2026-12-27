import { API_BASE_URL } from './api.config';
import { AuthService, AdminUser } from './auth.service';

export interface RoleRecord {
  id: string;
  name: string;
  description?: string;
  permissions: string[];
  usersCount?: number;
  isSystem?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StaffMember extends AdminUser {
  roleInfo?: RoleRecord | null;
  createdAt?: string;
}

const getHeaders = () => {
  const token = AuthService.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export class RbacService {
  // Roles
  public static async getRoles(): Promise<RoleRecord[]> {
    const res = await fetch(`${API_BASE_URL}/admin/roles`, { headers: getHeaders() });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json?.message || 'Failed to load roles');
    return json.data || [];
  }

  public static async createRole(payload: {
    name: string;
    description?: string;
    permissions: string[];
  }): Promise<RoleRecord> {
    const res = await fetch(`${API_BASE_URL}/admin/roles`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json?.message || 'Failed to create role');
    return json.data;
  }

  public static async updateRole(
    id: string,
    payload: { name?: string; description?: string; permissions?: string[] }
  ): Promise<RoleRecord> {
    const res = await fetch(`${API_BASE_URL}/admin/roles/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json?.message || 'Failed to update role');
    return json.data;
  }

  public static async deleteRole(id: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/admin/roles/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json?.message || 'Failed to delete role');
  }

  // Staff
  public static async getStaffPaginated(params?: {
    search?: string;
    isActive?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: StaffMember[];
    count: number;
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const sp = new URLSearchParams();
    if (params?.search) sp.append('search', params.search);
    if (params?.isActive && params.isActive !== 'All') sp.append('isActive', params.isActive);
    sp.append('page', String(params?.page || 1));
    sp.append('limit', String(params?.limit || 10));

    const res = await fetch(`${API_BASE_URL}/admin/staff?${sp.toString()}`, {
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json?.message || 'Failed to load staff');
    const data: StaffMember[] = json.data || [];
    const total = json.pagination?.total ?? json.count ?? data.length;
    const limit = json.pagination?.limit ?? (params?.limit || 10);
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

  public static async getStaff(): Promise<StaffMember[]> {
    const res = await this.getStaffPaginated({ page: 1, limit: 200 });
    return res.data;
  }

  public static async createStaff(payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    roleId?: string;
    role?: string;
    isActive?: boolean;
  }): Promise<StaffMember> {
    const res = await fetch(`${API_BASE_URL}/admin/staff`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json?.message || 'Failed to create staff');
    return json.data;
  }

  public static async updateStaff(
    id: string,
    payload: {
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
      roleId?: string;
      role?: string;
      isActive?: boolean;
    }
  ): Promise<StaffMember> {
    const res = await fetch(`${API_BASE_URL}/admin/staff/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json?.message || 'Failed to update staff');
    return json.data;
  }

  public static async deleteStaff(id: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/admin/staff/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json?.message || 'Failed to delete staff');
  }
}
