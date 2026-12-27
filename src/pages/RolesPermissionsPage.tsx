import React, { useState, useEffect } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { RbacService, RoleRecord } from '@/services/rbac.service';
import { PERMISSIONS } from '@/utils/permissions';
import { Shield, Plus, Edit2, Trash2, Check, X, Users, Lock } from 'lucide-react';

const PERMISSION_GROUPS = [
  {
    label: 'Core Portal',
    items: [
      { key: PERMISSIONS.VIEW_DASHBOARD, label: 'Dashboard' },
      { key: PERMISSIONS.VIEW_CLIENTS, label: 'Clients' },
      { key: PERMISSIONS.VIEW_REGISTRATIONS, label: 'Registrations' },
      { key: PERMISSIONS.VIEW_SUBMISSIONS, label: 'Submissions' },
      { key: PERMISSIONS.VIEW_DOCUMENTS, label: 'Documents' },
      { key: PERMISSIONS.VIEW_CALENDAR, label: 'Calendar' },
    ],
  },
  {
    label: 'Tax Workflow',
    items: [
      { key: PERMISSIONS.VIEW_TAX_PREP, label: 'Tax Preparation' },
      { key: PERMISSIONS.VIEW_FILING, label: 'Tax Filing' },
      { key: PERMISSIONS.VIEW_REFERRALS, label: 'Referrals' },
    ],
  },
  {
    label: 'Calls & Lead Assigning',
    items: [
      { key: PERMISSIONS.VIEW_TELECRM_ASSIGN, label: 'Sheets, Assign & Logs' },
      { key: PERMISSIONS.VIEW_TELECRM_MY_CALLS, label: 'My Calls Queue' },
    ],
  },
  {
    label: 'Website & Administration',
    items: [
      { key: PERMISSIONS.VIEW_SERVICES, label: 'Services' },
      { key: PERMISSIONS.VIEW_STAFF_MANAGEMENT, label: 'Staff Management' },
      { key: PERMISSIONS.VIEW_ROLES_PERMISSIONS, label: 'Roles & Permissions' },
      { key: PERMISSIONS.VIEW_SETTINGS, label: 'Settings' },
    ],
  },
];

export default function RolesPermissionsPage() {
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<RoleRecord | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await RbacService.getRoles();
      setRoles(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setSelectedPerms([PERMISSIONS.VIEW_DASHBOARD]);
    setShowModal(true);
  };

  const openEdit = (role: RoleRecord) => {
    setEditing(role);
    setName(role.name);
    setDescription(role.description || '');
    setSelectedPerms(role.permissions || []);
    setShowModal(true);
  };

  const togglePerm = (perm: string) => {
    setSelectedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      if (editing) {
        await RbacService.updateRole(editing.id, {
          name,
          description,
          permissions: selectedPerms,
        });
      } else {
        await RbacService.createRole({
          name,
          description,
          permissions: selectedPerms,
        });
      }
      setShowModal(false);
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (role: RoleRecord) => {
    if (!confirm(`Delete role "${role.name}"?`)) return;
    try {
      await RbacService.deleteRole(role.id);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete role');
    }
  };

  return (
    <AdminLayout onRefresh={fetchData} isRefreshing={loading}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
            Roles &amp; Permissions
          </h2>
          <p className="text-xs sm:text-sm text-text-light mt-0.5">
            Configure access control roles and module-level permissions for staff members.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Role
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {roles.map((role) => {
          const totalPerms = Object.keys(PERMISSIONS).length;
          const enabledCount = role.permissions?.length || 0;
          const coveragePct = totalPerms > 0 ? Math.min(100, Math.round((enabledCount / totalPerms) * 100)) : 0;
          const isSystem = Boolean(role.isSystem);
          const formatPerm = (perm: string) =>
            perm
              .replace(/^VIEW_/, '')
              .replace(/_/g, ' ')
              .toLowerCase()
              .replace(/\b\w/g, (c) => c.toUpperCase());

          return (
            <div
              key={role.id}
              className="group bg-white rounded-md border border-border-subtle hover:border-brand-primary/50 hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col justify-between"
            >
              {/* Top Accent Strip */}
              <div className={`h-1 w-full ${isSystem ? 'bg-brand-accent' : 'bg-brand-primary'}`} />

              <div className="p-5 space-y-4 flex-1">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${
                        isSystem
                          ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20'
                          : 'bg-brand-primary/10 text-brand-primary border border-brand-primary/20'
                      }`}
                    >
                      <Shield className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold text-text-dark truncate group-hover:text-brand-primary transition-colors">
                        {role.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-text-light">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Users className="w-3 h-3" />
                          {role.usersCount ?? 0} {(role.usersCount ?? 0) === 1 ? 'member' : 'members'}
                        </span>
                        <span className="text-border-subtle">•</span>
                        <span className="tabular-nums">{coveragePct}% access</span>
                      </div>
                    </div>
                  </div>

                  {isSystem ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-brand-accent/10 border border-brand-accent/20 text-[10px] font-medium text-brand-accent shrink-0">
                      <Lock className="w-2.5 h-2.5" />
                      System
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-sm bg-brand-primary/10 border border-brand-primary/20 text-[10px] font-medium text-brand-primary shrink-0">
                      Custom
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="text-xs text-text-mid leading-relaxed min-h-[34px]">
                  {role.description || 'Custom role with tailored module access permissions.'}
                </p>

                {/* Permission Coverage Bar */}
                <div className="space-y-1.5 bg-bg-light border border-border-subtle rounded-sm p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-text-mid">Permissions Enabled</span>
                    <span className="font-semibold text-text-dark tabular-nums">
                      {enabledCount} / {totalPerms}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isSystem ? 'bg-brand-accent' : 'bg-brand-primary'
                      }`}
                      style={{ width: `${coveragePct}%` }}
                    />
                  </div>
                </div>

                {/* Permission Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {(role.permissions || []).slice(0, 5).map((perm) => (
                    <span
                      key={perm}
                      className="px-2 py-1 rounded-sm bg-white border border-border-subtle text-[11px] font-medium text-text-dark"
                    >
                      {formatPerm(perm)}
                    </span>
                  ))}
                  {enabledCount > 5 && (
                    <span className="px-2 py-1 rounded-sm bg-brand-primary/10 text-brand-primary border border-brand-primary/20 text-[11px] font-medium">
                      +{enabledCount - 5} more
                    </span>
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="px-5 py-3 bg-bg-light border-t border-border-subtle flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(role)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Permissions
                </button>
                {!isSystem ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(role)}
                    className="p-1.5 rounded-sm bg-white border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors cursor-pointer"
                    title="Delete Role"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ) : (
                  <span className="text-[11px] text-text-light">Protected</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center justify-between">
              <h3 className="text-sm font-medium text-text-dark">
                {editing ? `Edit Role: ${editing.name}` : 'Create New Role'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-sm text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-text-dark">Role Name *</label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="font-medium text-text-dark">Description</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="font-medium text-text-dark">Module Permissions</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPerms(Object.values(PERMISSIONS))}
                    className="text-brand-primary hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-border-subtle">|</span>
                  <button
                    type="button"
                    onClick={() => setSelectedPerms([])}
                    className="text-text-light hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {PERMISSION_GROUPS.map((group) => (
                  <div
                    key={group.label}
                    className="p-3.5 rounded-sm bg-bg-light border border-border-subtle space-y-2.5"
                  >
                    <p className="font-medium text-text-dark">{group.label}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {group.items.map((item) => {
                        const checked = selectedPerms.includes(item.key);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => togglePerm(item.key)}
                            className={`flex items-center gap-2 px-2.5 py-2 rounded-sm border text-left transition-colors cursor-pointer ${
                              checked
                                ? 'bg-white border-brand-primary text-brand-primary font-medium'
                                : 'bg-white/60 border-border-subtle text-text-mid hover:border-slate-300'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-xs flex items-center justify-center border shrink-0 ${
                                checked
                                  ? 'bg-brand-primary border-brand-primary text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-sm border border-border-subtle text-text-dark hover:bg-bg-light cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white font-medium cursor-pointer"
                >
                  Save Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
