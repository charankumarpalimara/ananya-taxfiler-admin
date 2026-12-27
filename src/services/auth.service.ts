import { API_BASE_URL } from './api.config';
import { userHasPermission, userHasAnyPermission } from '@/utils/permissions';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  roleId?: string;
  phone?: string;
  permissions?: string[];
  isMainAdmin?: boolean;
  isActive?: boolean;
  lastLogin?: string;
}

export interface AuthResponse {
  token: string;
  user: AdminUser;
}

export class AuthService {
  private static TOKEN_KEY = 'admin_token';
  private static USER_KEY = 'admin_user';
  private static AUTH_EVENT = 'ananya_admin_auth_changed';

  private static notifyChange(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(this.AUTH_EVENT));
    }
  }

  public static subscribe(callback: () => void): () => void {
    if (typeof window === 'undefined') return () => {};
    window.addEventListener(this.AUTH_EVENT, callback);
    window.addEventListener('storage', callback);
    return () => {
      window.removeEventListener(this.AUTH_EVENT, callback);
      window.removeEventListener('storage', callback);
    };
  }

  public static async login(email: string, password: string): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const json = await res.json();
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json?.message || 'Invalid email or password');
    }

    const { token, user } = json.data;
    this.setSession(token, user);
    return { token, user };
  }

  public static async getMe(): Promise<AdminUser | null> {
    const token = this.getToken();
    if (!token) return null;

    const res = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        this.clearSession();
      }
      return null;
    }

    const json = await res.json();
    if (json?.success && json?.data?.user) {
      const merged = { ...this.getUser(), ...json.data.user } as AdminUser;
      this.updateUser(merged);
      return merged;
    }
    return null;
  }

  public static setSession(token: string, user: AdminUser): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(this.TOKEN_KEY, token);
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
      document.cookie = `admin_token=${token}; path=/; max-age=604800; SameSite=Lax`;
      this.notifyChange();
    }
  }

  public static updateUser(userData: Partial<AdminUser>): void {
    if (typeof window !== 'undefined') {
      const current = this.getUser();
      const updated = { ...current, ...userData };
      localStorage.setItem(this.USER_KEY, JSON.stringify(updated));
      this.notifyChange();
    }
  }

  public static clearSession(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.USER_KEY);
      document.cookie = 'admin_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      this.notifyChange();
    }
  }

  public static getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(this.TOKEN_KEY);
  }

  public static getUser(): AdminUser | null {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(this.USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  public static logout(): void {
    this.clearSession();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  public static isTokenExpired(token: string | null): boolean {
    if (!token) return true;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return true;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      const payload = JSON.parse(atob(padded));
      if (typeof payload.exp !== 'number') return false;
      return payload.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }

  public static isAuthenticated(): boolean {
    const token = this.getToken();
    const user = this.getUser();
    if (!token || !user || this.isTokenExpired(token)) {
      if (token || user) {
        this.clearSession();
      }
      return false;
    }
    return true;
  }

  public static installFetchInterceptor(): void {
    if (typeof window === 'undefined' || (window as any).__ananyaAuthInterceptor) return;
    (window as any).__ananyaAuthInterceptor = true;
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await originalFetch(input, init);
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const isApiCall = url.startsWith(API_BASE_URL);
      const isLoginCall = url.includes('/auth/login');
      if (isApiCall && !isLoginCall && res.status === 401) {
        this.clearSession();
        if (window.location.pathname !== '/login') {
          window.location.replace('/login');
        }
      }
      return res;
    };
  }

  public static hasPermission(permission: string): boolean {
    return userHasPermission(this.getUser(), permission);
  }

  public static hasAnyPermission(permissions: string[]): boolean {
    return userHasAnyPermission(this.getUser(), permissions);
  }
}
