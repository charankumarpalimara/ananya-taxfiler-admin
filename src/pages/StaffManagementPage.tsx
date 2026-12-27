import React, { useState, useEffect } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import { RbacService, StaffMember, RoleRecord } from '@/services/rbac.service';
import { Users, Plus, Edit2, Trash2, Shield, Search, X, Eye, EyeOff } from 'lucide-react';

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    roleId: '',
    isActive: true,
  });

  const fetchData = async (nextPage = page, nextLimit = pageSize, nextSearch = search) => {
    setLoading(true);
    try {
      const [staffRes, rolesData] = await Promise.all([
        RbacService.getStaffPaginated({
          search: nextSearch.trim() || undefined,
          page: nextPage,
          limit: nextLimit,
        }),
        roles.length > 0 ? Promise.resolve(roles) : RbacService.getRoles(),
      ]);
      setStaff(staffRes.data);
      setPagination({
        total: staffRes.pagination.total,
        totalPages: staffRes.pagination.totalPages,
      });
      if (roles.length === 0) setRoles(rolesData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData(page, pageSize, search);
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [page, pageSize, search]);

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      name: '',
      email: '',
      phone: '',
      password: '',
      roleId: roles[0]?.id || '',
      isActive: true,
    });
    setShowModal(true);
  };

  const openEdit = (member: StaffMember) => {
    setEditing(member);
    setError('');
    setForm({
      name: member.name,
      email: member.email,
      phone: member.phone || '',
      password: '',
      roleId: member.roleId || '',
      isActive: member.isActive !== false,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || (!editing && !form.password)) {
      setError('Name, email, and password are required.');
      return;
    }

    try {
      if (editing) {
        const payload: any = {
          name: form.name,
          email: form.email,
          phone: form.phone,
          roleId: form.roleId,
          isActive: form.isActive,
        };
        if (form.password) payload.password = form.password;
        await RbacService.updateStaff(editing.id, payload);
      } else {
        await RbacService.createStaff(form);
      }
      setShowModal(false);
      await fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to save staff member');
    }
  };

  const handleDelete = async (member: StaffMember) => {
    if (!confirm(`Delete staff member ${member.name}?`)) return;
    try {
      await RbacService.deleteStaff(member.id);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete staff member');
    }
  };

  const columns: Column<StaffMember>[] = [
    {
      key: 'name',
      header: 'Staff Member',
      cell: (row) => (
        <div className="flex items-center gap-3 min-w-[190px]">
          <div className="w-9 h-9 rounded-sm bg-brand-primary text-white flex items-center justify-center font-semibold text-base shrink-0">
            {row.name?.[0]?.toUpperCase() || 'S'}
          </div>
          <div>
            <p className="text-sm font-medium text-text-dark leading-snug">{row.name}</p>
            <p className="text-xs text-text-mid leading-snug">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Assigned Role',
      cell: (row) => (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-brand-primary/10 text-brand-primary border border-brand-primary/20 text-[11px] font-medium">
          <Shield className="w-3 h-3" />
          {row.roleInfo?.name || row.role || 'Staff'}
        </span>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      cell: (row) => <span className="text-xs text-text-mid">{row.phone || '—'}</span>,
    },
    {
      key: 'isActive',
      header: 'Status',
      cell: (row) =>
        row.isActive !== false ? (
          <span className="px-2.5 py-0.5 rounded-sm text-[11px] font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">
            Active
          </span>
        ) : (
          <span className="px-2.5 py-0.5 rounded-sm text-[11px] font-medium border bg-rose-50 text-rose-700 border-rose-200">
            Inactive
          </span>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(row)}
            className="p-1.5 rounded-sm bg-brand-primary/10 text-brand-primary hover:bg-brand-primary hover:text-white transition-colors cursor-pointer"
            title="Edit Staff"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {!row.isMainAdmin && row.role !== 'superadmin' && (
            <button
              type="button"
              onClick={() => handleDelete(row)}
              className="p-1.5 rounded-sm bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
              title="Delete Staff"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminLayout onRefresh={() => fetchData(page, pageSize, search)} isRefreshing={loading}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
            Staff Management
          </h2>
          <p className="text-xs sm:text-sm text-text-light mt-0.5">
            Create admin and consultant accounts and assign role-based permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Staff Member
        </button>
      </div>

      <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search staff by name, email, or role..."
            className="w-full pl-10 pr-4 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
          />
        </div>
        <div className="text-xs text-text-light">
          Total Staff: <span className="font-medium text-text-dark">{pagination.total}</span>
        </div>
      </div>

      <DataTable
        data={staff}
        columns={columns}
        getRowId={(r) => r.id}
        searchable={false}
        loading={loading}
        emptyMessage={loading ? 'Loading staff members...' : 'No staff members found'}
        footerLabel="Ananya Tax Co • Staff Management"
        serverPagination={{
          page,
          limit: pageSize,
          total: pagination.total,
          totalPages: pagination.totalPages,
          onPageChange: (nextPage) => setPage(nextPage),
          onPageSizeChange: (newSize) => {
            setPageSize(newSize);
            setPage(1);
          },
        }}
      />

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-brand-primary" />
                <h3 className="text-sm font-medium text-text-dark">
                  {editing ? 'Edit Staff Member' : 'Add Staff Member'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-sm text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs">
              {error && (
                <div className="p-2.5 rounded-sm bg-rose-50 border border-rose-200 text-rose-700">
                  {error}
                </div>
              )}
              <div>
                <label className="font-medium text-text-dark">Full Name *</label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="font-medium text-text-dark">Email *</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="font-medium text-text-dark">Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="font-medium text-text-dark">
                  Password {editing ? '(leave blank to keep current)' : '*'}
                </label>
                <div className="relative mt-1">
                  <input
                    required={!editing}
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-3 py-2 pr-9 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-light cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-text-dark">Role</label>
                  <select
                    value={form.roleId}
                    onChange={(e) => setForm({ ...form, roleId: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  >
                    <option value="">Select Role</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-medium text-text-dark">Status</label>
                  <select
                    value={form.isActive ? 'Active' : 'Inactive'}
                    onChange={(e) => setForm({ ...form, isActive: e.target.value === 'Active' })}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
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
                  {editing ? 'Update Staff' : 'Create Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
