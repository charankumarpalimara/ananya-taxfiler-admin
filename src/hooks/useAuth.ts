import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthService, AdminUser } from '@/services/auth.service';
import {
  userHasPermission,
  userHasAnyPermission,
  getDefaultAdminRoute,
} from '@/utils/permissions';

export function useAuth() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AdminUser | null>(() => AuthService.getUser());
  const [token, setToken] = useState<string | null>(() => AuthService.getToken());

  useEffect(() => {
    const sync = () => {
      setUser(AuthService.getUser());
      setToken(AuthService.getToken());
    };
    return AuthService.subscribe(sync);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await AuthService.login(email, password);
      navigate(getDefaultAdminRoute(res.user));
      return res;
    },
    [navigate]
  );

  const logout = useCallback(() => {
    AuthService.logout();
  }, []);

  const checkPermission = useCallback(
    (permission?: string) => userHasPermission(user, permission),
    [user]
  );

  const checkAnyPermission = useCallback(
    (permissions: string[]) => userHasAnyPermission(user, permissions),
    [user]
  );

  return {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    login,
    logout,
    checkPermission,
    checkAnyPermission,
  };
}
