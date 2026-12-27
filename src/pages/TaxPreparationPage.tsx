import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import { TaxFilingService, TaxFilingRecord } from '@/services/taxFiling.service';
import {
  Calculator,
  Search,
  Plus,
  CheckCircle2,
  Clock,
  Lock,
  Unlock,
  Eye,
  Trash2,
  X,
  DollarSign,
} from 'lucide-react';

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  PREPARATION_PHASE1: {
    label: 'Phase 1 Prep',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  REVIEW_PENDING: {
    label: 'Review Pending',
    cls: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  PREPARATION_PHASE2: {
    label: 'Phase 2 Prep',
    cls: 'bg-brand-accent/10 text-brand-accent border-brand-accent/25',
  },
  FILING_READY: {
    label: 'Filing Ready',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  FILED: {
    label: 'Filed',
    cls: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

export default function TaxPreparationPage() {
  const [items, setItems] = useState<TaxFilingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('All');
  const [selected, setSelected] = useState<TaxFilingRecord | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    userName: '',
    userEmail: '',
    taxYear: new Date().getFullYear() - 1,
    grossIncome: 0,
    deductions: 0,
    taxLiability: 0,
    refundAmount: 0,
    amountPayable: 0,
    totalPayAmount: 0,
    feePayable: 0,
    discount: 0,
    status: 'PREPARATION_PHASE1' as TaxFilingRecord['status'],
    notes: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await TaxFilingService.getAll();
      setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.userName.toLowerCase().includes(q) ||
        item.userEmail.toLowerCase().includes(q) ||
        String(item.taxYear).includes(q);
      const matchesPhase = phaseFilter === 'All' || item.status === phaseFilter;
      return matchesSearch && matchesPhase;
    });
  }, [items, search, phaseFilter]);

  const stats = useMemo(() => {
    return {
      total: items.length,
      phase1: items.filter((i) => i.status === 'PREPARATION_PHASE1').length,
      phase2: items.filter((i) => i.status === 'PREPARATION_PHASE2' || i.status === 'REVIEW_PENDING').length,
      ready: items.filter((i) => i.status === 'FILING_READY' || i.status === 'FILED').length,
    };
  }, [items]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.userName.trim()) return;
    setSaving(true);
    try {
      await TaxFilingService.create(form);
      setShowCreateModal(false);
      setForm({
        userName: '',
        userEmail: '',
        taxYear: new Date().getFullYear() - 1,
        grossIncome: 0,
        deductions: 0,
        taxLiability: 0,
        refundAmount: 0,
        amountPayable: 0,
        totalPayAmount: 0,
        feePayable: 0,
        discount: 0,
        status: 'PREPARATION_PHASE1',
        notes: '',
      });
      await fetchData();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickUpdate = async (id: string, patch: Partial<TaxFilingRecord>) => {
    try {
      const updated = await TaxFilingService.update(id, patch);
      setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
      if (selected?.id === id) setSelected(updated);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this tax preparation record?')) return;
    try {
      await TaxFilingService.remove(id);
      setItems((prev) => prev.filter((it) => it.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch (err) {
      console.error(err);
    }
  };

  const columns: Column<TaxFilingRecord>[] = [
    {
      key: 'userName',
      header: 'Client',
      cell: (row) => (
        <div className="min-w-[160px]">
          <p className="font-medium text-text-dark">{row.userName}</p>
          <p className="text-[11px] text-text-light">{row.userEmail || '—'}</p>
        </div>
      ),
    },
    {
      key: 'taxYear',
      header: 'Tax Year',
      cell: (row) => <span className="font-medium text-text-dark tabular-nums">{row.taxYear}</span>,
    },
    {
      key: 'grossIncome',
      header: 'Gross / Taxable',
      cell: (row) => (
        <div className="tabular-nums">
          <p className="font-medium text-text-dark">${Number(row.grossIncome || 0).toLocaleString()}</p>
          <p className="text-[11px] text-text-light">
            Taxable: ${Number(row.taxableIncome || 0).toLocaleString()}
          </p>
        </div>
      ),
    },
    {
      key: 'refundAmount',
      header: 'Refund / Payable',
      cell: (row) =>
        row.refundAmount > 0 ? (
          <span className="text-emerald-700 font-medium tabular-nums">
            +${Number(row.refundAmount).toLocaleString()} Refund
          </span>
        ) : (
          <span className="text-amber-700 font-medium tabular-nums">
            ${Number(row.amountPayable || 0).toLocaleString()} Due
          </span>
        ),
    },
    {
      key: 'status',
      header: 'Stage',
      cell: (row) => {
        const meta = STATUS_LABELS[row.status] || STATUS_LABELS.PREPARATION_PHASE1;
        return (
          <span className={`px-2.5 py-0.5 rounded-sm text-[11px] font-medium border ${meta.cls}`}>
            {meta.label}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => handleQuickUpdate(row.id, { isLocked: !row.isLocked })}
            className={`p-1.5 rounded-sm transition-colors cursor-pointer ${
              row.isLocked
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'bg-bg-light text-text-mid hover:bg-bg-subtle'
            }`}
            title={row.isLocked ? 'Unlock Preparation' : 'Lock Preparation'}
          >
            {row.isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setSelected(row)}
            className="p-1.5 rounded-sm bg-brand-primary/10 text-brand-primary hover:bg-brand-primary hover:text-white transition-colors cursor-pointer"
            title="View & Edit"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row.id)}
            className="p-1.5 rounded-sm bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout onRefresh={fetchData} isRefreshing={loading}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
            Tax Preparation
          </h2>
          <p className="text-xs sm:text-sm text-text-light mt-0.5">
            Track Phase 1 &amp; Phase 2 tax calculations, client approvals, and preparation fees.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Tax Preparation
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">Total Preparations</p>
            <p className="text-2xl font-medium text-text-dark mt-1 tabular-nums">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-brand-primary/10 text-brand-primary flex items-center justify-center">
            <Calculator className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">Phase 1 Prep</p>
            <p className="text-2xl font-medium text-amber-600 mt-1 tabular-nums">{stats.phase1}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">Phase 2 / Review</p>
            <p className="text-2xl font-medium text-brand-accent mt-1 tabular-nums">{stats.phase2}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-brand-accent/10 text-brand-accent flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">Ready / Filed</p>
            <p className="text-2xl font-medium text-emerald-600 mt-1 tabular-nums">{stats.ready}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters outside DataTable */}
      <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, email, or tax year..."
            className="w-full pl-10 pr-4 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
          />
        </div>
        <select
          value={phaseFilter}
          onChange={(e) => setPhaseFilter(e.target.value)}
          className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:border-brand-primary cursor-pointer"
        >
          <option value="All">All Stages</option>
          <option value="PREPARATION_PHASE1">Phase 1 Prep</option>
          <option value="REVIEW_PENDING">Review Pending</option>
          <option value="PREPARATION_PHASE2">Phase 2 Prep</option>
          <option value="FILING_READY">Filing Ready</option>
          <option value="FILED">Filed</option>
        </select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(r) => r.id}
        searchable={false}
        onRowClick={(r) => setSelected(r)}
        emptyMessage="No tax preparation records found"
        emptySubtext="Create a new tax preparation record to begin tracking client returns."
        footerLabel="Ananya Tax Co • Tax Preparation"
      />

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center justify-between">
              <h3 className="text-sm font-medium text-text-dark">New Tax Preparation</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-sm text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-text-dark">Client Name *</label>
                  <input
                    required
                    type="text"
                    value={form.userName}
                    onChange={(e) => setForm({ ...form, userName: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="font-medium text-text-dark">Client Email</label>
                  <input
                    type="email"
                    value={form.userEmail}
                    onChange={(e) => setForm({ ...form, userEmail: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="font-medium text-text-dark">Tax Year</label>
                  <input
                    type="number"
                    value={form.taxYear}
                    onChange={(e) => setForm({ ...form, taxYear: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="font-medium text-text-dark">Stage</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as TaxFilingRecord['status'] })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  >
                    <option value="PREPARATION_PHASE1">Phase 1 Prep</option>
                    <option value="REVIEW_PENDING">Review Pending</option>
                    <option value="PREPARATION_PHASE2">Phase 2 Prep</option>
                    <option value="FILING_READY">Filing Ready</option>
                  </select>
                </div>
                <div>
                  <label className="font-medium text-text-dark">Gross Income ($)</label>
                  <input
                    type="number"
                    value={form.grossIncome}
                    onChange={(e) => setForm({ ...form, grossIncome: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="font-medium text-text-dark">Deductions ($)</label>
                  <input
                    type="number"
                    value={form.deductions}
                    onChange={(e) => setForm({ ...form, deductions: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="font-medium text-text-dark">Refund Amount ($)</label>
                  <input
                    type="number"
                    value={form.refundAmount}
                    onChange={(e) => setForm({ ...form, refundAmount: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="font-medium text-text-dark">Preparation Fee ($)</label>
                  <input
                    type="number"
                    value={form.feePayable}
                    onChange={(e) => setForm({ ...form, feePayable: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-sm border border-border-subtle text-text-dark hover:bg-bg-light cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white font-medium cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail / Edit Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-text-dark">{selected.userName}</h3>
                <p className="text-[11px] text-text-light">
                  Tax Year {selected.taxYear} • {selected.userEmail || 'No email'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded-sm text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-bg-light p-3.5 rounded-sm border border-border-subtle">
                <div>
                  <span className="text-text-light block">Gross Income</span>
                  <span className="font-medium text-text-dark text-sm tabular-nums">
                    ${Number(selected.grossIncome || 0).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-text-light block">Taxable Income</span>
                  <span className="font-medium text-text-dark text-sm tabular-nums">
                    ${Number(selected.taxableIncome || 0).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-text-light block">Refund / Due</span>
                  <span className="font-medium text-emerald-700 text-sm tabular-nums">
                    {selected.refundAmount > 0
                      ? `+$${Number(selected.refundAmount).toLocaleString()} Refund`
                      : `$${Number(selected.amountPayable || 0).toLocaleString()} Payable`}
                  </span>
                </div>
                <div>
                  <span className="text-text-light block">Service Fee</span>
                  <span className="font-medium text-text-dark text-sm tabular-nums">
                    ${Number(selected.feePayable || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              <div>
                <label className="font-medium text-text-dark block mb-1.5">Update Stage</label>
                <select
                  value={selected.status}
                  onChange={(e) =>
                    handleQuickUpdate(selected.id, {
                      status: e.target.value as TaxFilingRecord['status'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                >
                  <option value="PREPARATION_PHASE1">Phase 1 Prep</option>
                  <option value="REVIEW_PENDING">Review Pending</option>
                  <option value="PREPARATION_PHASE2">Phase 2 Prep</option>
                  <option value="FILING_READY">Filing Ready</option>
                  <option value="FILED">Filed</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    handleQuickUpdate(selected.id, {
                      phase1Completed: !selected.phase1Completed,
                    })
                  }
                  className={`px-3 py-2 rounded-sm border text-left font-medium cursor-pointer transition-colors ${
                    selected.phase1Completed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-white border-border-subtle text-text-mid'
                  }`}
                >
                  {selected.phase1Completed ? '✓ Phase 1 Completed' : 'Mark Phase 1 Complete'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickUpdate(selected.id, {
                      phase2Completed: !selected.phase2Completed,
                    })
                  }
                  className={`px-3 py-2 rounded-sm border text-left font-medium cursor-pointer transition-colors ${
                    selected.phase2Completed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-white border-border-subtle text-text-mid'
                  }`}
                >
                  {selected.phase2Completed ? '✓ Phase 2 Completed' : 'Mark Phase 2 Complete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
