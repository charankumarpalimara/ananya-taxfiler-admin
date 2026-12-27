import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AuthService } from '@/services/auth.service';
import { getDefaultAdminRoute, userHasPermission } from '@/utils/permissions';

export function AdminProtectedRoute({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [authed, setAuthed] = useState(() => AuthService.isAuthenticated());

  useEffect(() => {
    const sync = () => setAuthed(AuthService.isAuthenticated());
    const unsub = AuthService.subscribe(sync);

    if (AuthService.isAuthenticated()) {
      AuthService.getMe().catch(() => {});
    } else {
      setAuthed(false);
    }

    const interval = setInterval(() => {
      if (!AuthService.isAuthenticated()) {
        setAuthed(false);
      }
    }, 60000);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [location.pathname]);

  if (!authed || !AuthService.isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

export function AdminPermissionRoute({
  permission,
  children,
}: {
  permission?: string;
  children: React.ReactNode;
}) {
  const user = AuthService.getUser();
  const location = useLocation();

  if (!permission || userHasPermission(user, permission)) {
    return <>{children}</>;
  }

  const fallbackRoute = getDefaultAdminRoute(user);
  if (fallbackRoute && fallbackRoute !== location.pathname && fallbackRoute !== '/login') {
    return <Navigate to={fallbackRoute} replace />;
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-sm border border-border-subtle p-8 text-center shadow-sm space-y-3">
        <div className="w-12 h-12 rounded-sm bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-base font-medium text-text-dark">Access Restricted</h2>
        <p className="text-xs text-text-light leading-relaxed">
          You do not have permission to view this section. Please contact your Super Admin to update your role permissions.
        </p>
      </div>
    </div>
  );
}
