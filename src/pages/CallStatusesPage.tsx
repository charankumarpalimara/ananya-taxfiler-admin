import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import { CallAssignService, CallStatusRecord } from '@/services/callAssign.service';
import { Tag, Plus, Edit2, Trash2, X, Search } from 'lucide-react';

const COLOR_PRESETS = ['#D48316', '#1D4A88', '#059669', '#F59E0B', '#DC2626', '#64748B', '#047857', '#7C3AED'];

export default function CallStatusesPage() {
  const [statuses, setStatuses] = useState<CallStatusRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [activeFilter, setActiveFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<CallStatusRecord | null>(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState<{
    name: string;
    type: 'Active' | 'Follow Up' | 'Final';
    color: string;
    needsDate: boolean;
    needsNote: boolean;
    hideToday: boolean;
    isActive: boolean;
  }>({
    name: '',
    type: 'Active',
    color: '#D48316',
    needsDate: false,
    needsNote: false,
    hideToday: false,
    isActive: true,
  });

  const fetchStatuses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await CallAssignService.getStatusesPaginated({
        type: typeFilter,
        isActive: activeFilter,
        search: search.trim() || undefined,
        page,
        limit,
      });
      setStatuses(res.data);
      setPagination(res.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, activeFilter, search, page, limit]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStatuses();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchStatuses]);

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      name: '',
      type: 'Active',
      color: '#D48316',
      needsDate: false,
      needsNote: false,
      hideToday: false,
      isActive: true,
    });
    setShowModal(true);
  };

  const openEdit = (item: CallStatusRecord) => {
    setEditing(item);
    setError('');
    setForm({
      name: item.name,
      type: item.type,
      color: item.color || '#D48316',
      needsDate: Boolean(item.needsDate),
      needsNote: Boolean(item.needsNote),
      hideToday: Boolean(item.hideToday),
      isActive: item.isActive !== false,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Status name is required.');
      return;
    }
    try {
      if (editing) {
        await CallAssignService.updateStatus(editing.id, form);
      } else {
        await CallAssignService.createStatus(form);
      }
      setShowModal(false);
      await fetchStatuses();
    } catch (err: any) {
      setError(err.message || 'Failed to save call status');
    }
  };

  const handleToggle = async (item: CallStatusRecord) => {
    // Optimistic update for snappy switch UX
    setStatuses((prev) =>
      prev.map((s) => (s.id === item.id ? { ...s, isActive: !s.isActive } : s))
    );
    try {
      const updated = await CallAssignService.toggleStatus(item.id);
      setStatuses((prev) => prev.map((s) => (s.id === item.id ? updated : s)));
    } catch (err) {
      console.error(err);
      await fetchStatuses();
    }
  };

  const handleDelete = async (item: CallStatusRecord) => {
    if (!confirm(`Delete call status "${item.name}"?`)) return;
    try {
      await CallAssignService.deleteStatus(item.id);
      await fetchStatuses();
    } catch (err: any) {
      alert(err.message || 'Failed to delete call status');
    }
  };

  const columns: Column<CallStatusRecord>[] = [
    {
      key: 'order',
      header: '#',
      cell: (row) => (
        <span className="font-mono text-xs text-text-light tabular-nums">
          {row.order + 1}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Status Badge',
      cell: (row) => (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium border"
          style={{
            backgroundColor: `${row.color}15`,
            borderColor: `${row.color}40`,
            color: row.color,
          }}
        >
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: row.color }} />
          {row.name}
        </span>
      ),
    },
    {
      key: 'rules',
      header: 'Rules',
      cell: (row) => (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {row.needsDate && (
            <span className="px-2 py-0.5 rounded-sm bg-amber-50 text-amber-700 border border-amber-200">
              Follow-Up Date
            </span>
          )}
          {row.needsNote && (
            <span className="px-2 py-0.5 rounded-sm bg-blue-50 text-blue-700 border border-blue-200">
              Note Required
            </span>
          )}
          {row.hideToday && (
            <span className="px-2 py-0.5 rounded-sm bg-slate-100 text-slate-700 border border-slate-300">
              Hide After Call
            </span>
          )}
          {!row.needsDate && !row.needsNote && !row.hideToday && (
            <span className="text-text-light">No extra rules</span>
          )}
        </div>
      ),
    },
    {
      key: 'isActive',
      header: 'Active',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={row.isActive}
            onClick={() => handleToggle(row)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${row.isActive ? 'bg-brand-primary' : 'bg-slate-300'
              }`}
            title={row.isActive ? 'Disable status' : 'Enable status'}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${row.isActive ? 'translate-x-4.5' : 'translate-x-1'
                }`}
            />
          </button>
          <span className={`text-[11px] font-medium ${row.isActive ? 'text-text-dark' : 'text-text-light'}`}>
            {row.isActive ? 'On' : 'Off'}
          </span>
        </div>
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
            title="Edit Status"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row)}
            className="p-1.5 rounded-sm bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
            title="Delete Status"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout onRefresh={fetchStatuses} isRefreshing={loading}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
            Call Statuses
          </h2>
          <p className="text-xs sm:text-sm text-text-light mt-0.5">
            Configure call outcome statuses, badge colors, and follow-up/note requirements used by agents.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium shadow-xs cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Call Status
        </button>
      </div>

      {/* Filters (outside DataTable) */}
      <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search call status name..."
            className="w-full pl-10 pr-4 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:border-brand-primary cursor-pointer"
          >
            <option value="All">All Categories</option>
            <option value="Active">Active</option>
            <option value="Follow Up">Follow Up</option>
            <option value="Final">Final</option>
          </select>
          <select
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:border-brand-primary cursor-pointer"
          >
            <option value="All">All States</option>
            <option value="true">Active Only</option>
            <option value="false">Disabled Only</option>
          </select>
        </div>
      </div>

      <DataTable
        data={statuses}
        columns={columns}
        getRowId={(r) => r.id}
        searchable={false}
        serverPagination={{
          page: pagination.page,
          limit: pagination.limit,
          total: pagination.total,
          totalPages: pagination.totalPages,
          onPageChange: (nextPage) => setPage(nextPage),
          onPageSizeChange: (nextSize) => {
            setLimit(nextSize);
            setPage(1);
          },
        }}
        emptyMessage={loading ? 'Loading call statuses...' : 'No call statuses match your filters'}
        footerLabel="Ananya Tax Co • Call Statuses"
      />

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-brand-primary" />
                <h3 className="text-sm font-medium text-text-dark">
                  {editing ? 'Edit Call Status' : 'Add Call Status'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
              {error && (
                <div className="p-2.5 rounded-sm bg-rose-50 border border-rose-200 text-rose-700">
                  {error}
                </div>
              )}
              <div>
                <label className="font-medium text-text-dark block mb-1">Status Name *</label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Voice Mail, Wrong Number, Busy"
                  className="w-full px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="font-medium text-text-dark block mb-1">Category</label>
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({ ...form, type: e.target.value as 'Active' | 'Follow Up' | 'Final' })
                  }
                  className="w-full px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                >
                  <option value="Active">Active (Keep in Queue)</option>
                  <option value="Follow Up">Follow Up</option>
                  <option value="Final">Final Outcome</option>
                </select>
              </div>

              <div>
                <label className="font-medium text-text-dark block mb-1.5">Badge Color</label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setForm({ ...form, color: hex })}
                      className={`w-7 h-7 rounded-sm border-2 cursor-pointer transition-transform ${form.color === hex ? 'border-text-dark scale-110' : 'border-transparent'
                        }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.needsDate}
                    onChange={(e) => setForm({ ...form, needsDate: e.target.checked })}
                    className="accent-brand-primary w-4 h-4"
                  />
                  <span className="text-text-dark">Require follow-up date</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.needsNote}
                    onChange={(e) => setForm({ ...form, needsNote: e.target.checked })}
                    className="accent-brand-primary w-4 h-4"
                  />
                  <span className="text-text-dark">Require call note</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.hideToday}
                    onChange={(e) => setForm({ ...form, hideToday: e.target.checked })}
                    className="accent-brand-primary w-4 h-4"
                  />
                  <span className="text-text-dark">Hide lead from today&apos;s queue after call</span>
                </label>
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
                  {editing ? 'Update Status' : 'Create Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
