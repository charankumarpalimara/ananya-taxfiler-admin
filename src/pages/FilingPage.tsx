import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import { TaxFilingService, TaxFilingRecord } from '@/services/taxFiling.service';
import {
  Send,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  X,
} from 'lucide-react';

export default function FilingPage() {
  const [filings, setFilings] = useState<TaxFilingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState<TaxFilingRecord | null>(null);
  const [confirmNumber, setConfirmNumber] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await TaxFilingService.getAll();
      setFilings(data);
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
    return filings.filter((f) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        f.userName.toLowerCase().includes(q) ||
        f.userEmail.toLowerCase().includes(q) ||
        (f.confirmationNumber || '').toLowerCase().includes(q);
      const matchesType =
        typeFilter === 'All' ||
        (typeFilter === 'UNSET' ? !f.filingType : f.filingType === typeFilter);
      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'ACCEPTED' && f.acceptanceStatus === 'ACCEPTED') ||
        (statusFilter === 'PENDING' && f.acceptanceStatus === 'PENDING') ||
        (statusFilter === 'REJECTED' && f.acceptanceStatus === 'REJECTED') ||
        (statusFilter === 'READY' && !f.filingType);
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [filings, search, typeFilter, statusFilter]);

  const stats = useMemo(
    () => ({
      total: filings.length,
      pending: filings.filter(
        (f) => f.filingType === 'E_FILING' && f.acceptanceStatus === 'PENDING'
      ).length,
      accepted: filings.filter((f) => f.acceptanceStatus === 'ACCEPTED').length,
      paper: filings.filter((f) => f.filingType === 'PAPER_FILING').length,
      ready: filings.filter((f) => !f.filingType).length,
    }),
    [filings]
  );

  const handleUpdate = async (id: string, patch: Partial<TaxFilingRecord>) => {
    try {
      const updated = await TaxFilingService.update(id, patch);
      setFilings((prev) => prev.map((f) => (f.id === id ? updated : f)));
      setSelected(updated);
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
      header: 'Year',
      cell: (row) => <span className="font-medium tabular-nums">{row.taxYear}</span>,
    },
    {
      key: 'filingType',
      header: 'Filing Type',
      cell: (row) =>
        row.filingType === 'E_FILING' ? (
          <span className="px-2 py-0.5 rounded-sm bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-medium">
            E-Filing
          </span>
        ) : row.filingType === 'PAPER_FILING' ? (
          <span className="px-2 py-0.5 rounded-sm bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-medium">
            Paper Filing
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-sm bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-medium">
            Ready to File
          </span>
        ),
    },
    {
      key: 'confirmationNumber',
      header: 'Confirmation #',
      cell: (row) => (
        <span className="font-mono text-xs text-text-mid">
          {row.confirmationNumber || '—'}
        </span>
      ),
    },
    {
      key: 'acceptanceStatus',
      header: 'IRS Status',
      cell: (row) => {
        if (row.filingType === 'PAPER_FILING') {
          return (
            <span className="px-2.5 py-0.5 rounded-sm text-[11px] font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">
              {row.paperFilingConfirmed ? 'Paper Confirmed' : 'Paper Pending'}
            </span>
          );
        }
        if (row.acceptanceStatus === 'ACCEPTED') {
          return (
            <span className="px-2.5 py-0.5 rounded-sm text-[11px] font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">
              Accepted
            </span>
          );
        }
        if (row.acceptanceStatus === 'REJECTED') {
          return (
            <span className="px-2.5 py-0.5 rounded-sm text-[11px] font-medium border bg-rose-50 text-rose-700 border-rose-200">
              Rejected
            </span>
          );
        }
        if (row.acceptanceStatus === 'PENDING') {
          return (
            <span className="px-2.5 py-0.5 rounded-sm text-[11px] font-medium border bg-amber-50 text-amber-700 border-amber-200">
              Pending IRS
            </span>
          );
        }
        return <span className="text-xs text-text-light">Not Submitted</span>;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelected(row);
            setConfirmNumber(row.confirmationNumber || '');
            setRejectionReason(row.rejectionReason || '');
          }}
          className="px-3 py-1.5 rounded-sm bg-brand-primary/10 text-brand-primary hover:bg-brand-primary hover:text-white text-xs font-medium transition-colors cursor-pointer"
        >
          Manage Filing
        </button>
      ),
    },
  ];

  return (
    <AdminLayout onRefresh={fetchData} isRefreshing={loading}>
      <div>
        <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
          Tax Filing Management
        </h2>
        <p className="text-xs sm:text-sm text-text-light mt-0.5">
          Submit E-Filings, confirm Paper Filings, and track IRS acceptance status.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">Ready to File</p>
            <p className="text-2xl font-medium text-text-dark mt-1 tabular-nums">{stats.ready}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-brand-primary/10 text-brand-primary flex items-center justify-center">
            <Send className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">E-Filing Pending</p>
            <p className="text-2xl font-medium text-amber-600 mt-1 tabular-nums">{stats.pending}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">IRS Accepted</p>
            <p className="text-2xl font-medium text-emerald-600 mt-1 tabular-nums">{stats.accepted}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">Paper Filings</p>
            <p className="text-2xl font-medium text-brand-accent mt-1 tabular-nums">{stats.paper}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-brand-accent/10 text-brand-accent flex items-center justify-center">
            <FileText className="w-5 h-5" />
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
            placeholder="Search by client name, email, or confirmation #..."
            className="w-full pl-10 pr-4 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:border-brand-primary cursor-pointer"
          >
            <option value="All">All Types</option>
            <option value="E_FILING">E-Filing</option>
            <option value="PAPER_FILING">Paper Filing</option>
            <option value="UNSET">Not Submitted</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:border-brand-primary cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="READY">Ready to File</option>
            <option value="PENDING">Pending IRS</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(r) => r.id}
        searchable={false}
        onRowClick={(r) => {
          setSelected(r);
          setConfirmNumber(r.confirmationNumber || '');
          setRejectionReason(r.rejectionReason || '');
        }}
        emptyMessage="No tax filings found"
        emptySubtext="Create records in Tax Preparation first to manage their filing status here."
        footerLabel="Ananya Tax Co • Tax Filing"
      />

      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-text-dark">{selected.userName}</h3>
                <p className="text-[11px] text-text-light">Tax Year {selected.taxYear}</p>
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
              <div>
                <label className="font-medium text-text-dark block mb-1">
                  E-File Confirmation Number
                </label>
                <input
                  type="text"
                  value={confirmNumber}
                  onChange={(e) => setConfirmNumber(e.target.value)}
                  placeholder="EF-2025-001234"
                  className="w-full px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleUpdate(selected.id, {
                      filingType: 'E_FILING',
                      status: 'FILED',
                      confirmationNumber: confirmNumber || `EF-${Date.now()}`,
                      acceptanceStatus: 'PENDING',
                      submissionDate: new Date().toISOString(),
                    })
                  }
                  className="px-3 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white font-medium cursor-pointer"
                >
                  Submit E-Filing
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdate(selected.id, {
                      filingType: 'PAPER_FILING',
                      status: 'FILED',
                      paperFilingConfirmed: true,
                      paperFilingConfirmedAt: new Date().toISOString(),
                    })
                  }
                  className="px-3 py-2 rounded-sm border border-border-subtle bg-bg-light hover:bg-bg-subtle text-text-dark font-medium cursor-pointer"
                >
                  Confirm Paper Filing
                </button>
              </div>

              {selected.filingType === 'E_FILING' && (
                <div className="pt-3 border-t border-border-subtle space-y-2.5">
                  <p className="font-medium text-text-dark">IRS Acceptance Decision</p>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Rejection reason (if rejected)..."
                    className="w-full px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdate(selected.id, {
                          acceptanceStatus: 'ACCEPTED',
                          acceptanceDate: new Date().toISOString(),
                        })
                      }
                      className="px-3 py-2 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white font-medium cursor-pointer"
                    >
                      Mark Accepted
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdate(selected.id, {
                          acceptanceStatus: 'REJECTED',
                          rejectionReason: rejectionReason || 'Rejected by IRS',
                        })
                      }
                      className="px-3 py-2 rounded-sm bg-rose-600 hover:bg-rose-700 text-white font-medium cursor-pointer flex items-center justify-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Mark Rejected
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
