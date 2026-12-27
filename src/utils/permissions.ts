export const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  TAX_CONSULTANT: 'Tax Consultant',
  SUPPORT_STAFF: 'Support Staff',
} as const;

export const PERMISSIONS = {
  // Core Portal
  VIEW_DASHBOARD: 'VIEW_DASHBOARD',
  VIEW_CLIENTS: 'VIEW_CLIENTS',
  VIEW_REGISTRATIONS: 'VIEW_REGISTRATIONS',
  VIEW_SUBMISSIONS: 'VIEW_SUBMISSIONS',
  VIEW_DOCUMENTS: 'VIEW_DOCUMENTS',
  VIEW_CALENDAR: 'VIEW_CALENDAR',

  // Tax Workflow
  VIEW_TAX_PREP: 'VIEW_TAX_PREP',
  VIEW_FILING: 'VIEW_FILING',
  VIEW_REFERRALS: 'VIEW_REFERRALS',

  // Calls & Lead Assigning
  VIEW_TELECRM_ASSIGN: 'VIEW_TELECRM_ASSIGN',
  VIEW_TELECRM_MY_CALLS: 'VIEW_TELECRM_MY_CALLS',

  // Website & System
  VIEW_SERVICES: 'VIEW_SERVICES',
  VIEW_STAFF_MANAGEMENT: 'VIEW_STAFF_MANAGEMENT',
  VIEW_ROLES_PERMISSIONS: 'VIEW_ROLES_PERMISSIONS',
  VIEW_SETTINGS: 'VIEW_SETTINGS',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  [ROLES.SUPER_ADMIN]: Object.values(PERMISSIONS),
  superadmin: Object.values(PERMISSIONS),
  admin: Object.values(PERMISSIONS),
  [ROLES.TAX_CONSULTANT]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_CLIENTS,
    PERMISSIONS.VIEW_REGISTRATIONS,
    PERMISSIONS.VIEW_SUBMISSIONS,
    PERMISSIONS.VIEW_DOCUMENTS,
    PERMISSIONS.VIEW_CALENDAR,
    PERMISSIONS.VIEW_TAX_PREP,
    PERMISSIONS.VIEW_FILING,
    PERMISSIONS.VIEW_REFERRALS,
  ],
  [ROLES.SUPPORT_STAFF]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_CLIENTS,
    PERMISSIONS.VIEW_REGISTRATIONS,
    PERMISSIONS.VIEW_SUBMISSIONS,
    PERMISSIONS.VIEW_DOCUMENTS,
    PERMISSIONS.VIEW_CALENDAR,
  ],
};

export interface PermissionUser {
  role?: string;
  isMainAdmin?: boolean;
  permissions?: string[];
}

export const isFullAccessAdmin = (user?: PermissionUser | null): boolean => {
  if (!user) return false;
  if (user.isMainAdmin) return true;
  if (Array.isArray(user.permissions) && user.permissions.length > 0) {
    return false;
  }
  const normalizedRole = String(user.role || '').trim().toLowerCase();
  return ['super admin', 'super_admin', 'superadmin', 'admin'].includes(normalizedRole);
};

export const userHasPermission = (
  user: PermissionUser | null | undefined,
  permission?: string
): boolean => {
  if (!permission) return true;
  if (!user) return false;
  if (isFullAccessAdmin(user)) return true;
  if (Array.isArray(user.permissions)) {
    return user.permissions.includes(permission);
  }
  const rolePerms = user.role ? ROLE_PERMISSIONS[user.role] : undefined;
  return Array.isArray(rolePerms) ? rolePerms.includes(permission) : false;
};

export const userHasAnyPermission = (
  user: PermissionUser | null | undefined,
  permissions: string[]
): boolean => {
  return permissions.some((p) => userHasPermission(user, p));
};

export const ADMIN_ROUTE_PERMISSIONS: Array<{ path: string; permission: string }> = [
  { path: '/', permission: PERMISSIONS.VIEW_DASHBOARD },
  { path: '/clients', permission: PERMISSIONS.VIEW_CLIENTS },
  { path: '/registrations', permission: PERMISSIONS.VIEW_REGISTRATIONS },
  { path: '/submissions', permission: PERMISSIONS.VIEW_SUBMISSIONS },
  { path: '/documents', permission: PERMISSIONS.VIEW_DOCUMENTS },
  { path: '/calendar', permission: PERMISSIONS.VIEW_CALENDAR },
  { path: '/tax-preparation', permission: PERMISSIONS.VIEW_TAX_PREP },
  { path: '/filing', permission: PERMISSIONS.VIEW_FILING },
  { path: '/referrals', permission: PERMISSIONS.VIEW_REFERRALS },
  { path: '/call-assign/sheets', permission: PERMISSIONS.VIEW_TELECRM_ASSIGN },
  { path: '/call-assign/give-data', permission: PERMISSIONS.VIEW_TELECRM_ASSIGN },
  { path: '/call-assign/my-calls', permission: PERMISSIONS.VIEW_TELECRM_MY_CALLS },
  { path: '/call-assign/logs', permission: PERMISSIONS.VIEW_TELECRM_ASSIGN },
  { path: '/services', permission: PERMISSIONS.VIEW_SERVICES },
  { path: '/settings/team', permission: PERMISSIONS.VIEW_STAFF_MANAGEMENT },
  { path: '/settings/roles', permission: PERMISSIONS.VIEW_ROLES_PERMISSIONS },
  { path: '/settings', permission: PERMISSIONS.VIEW_SETTINGS },
];

export const getDefaultAdminRoute = (user?: PermissionUser | null): string => {
  if (!user) return '/login';
  const match = ADMIN_ROUTE_PERMISSIONS.find((r) => userHasPermission(user, r.permission));
  return match ? match.path : '/';
};
