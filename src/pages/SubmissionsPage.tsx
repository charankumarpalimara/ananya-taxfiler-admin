import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import SubmissionDetailModal from '@/components/SubmissionDetailModal';
import NewSubmissionModal from '@/components/NewSubmissionModal';
import { Submission, SubmissionStatus } from '@/types';
import { SubmissionsService } from '@/services/submissions.service';
import { Download, Eye, Trash2, Calendar, Clock, Mail, Phone, Plus, Inbox, CheckCircle2, CalendarCheck, Search } from 'lucide-react';

const SUBMISSION_STATUSES: string[] = [
  'All',
  'New',
  'In Progress',
  'Contacted',
  'Completed',
  'Archived',
];

const SERVICE_OPTIONS: string[] = [
  'All',
  'Tax Preparation',
  'Bookkeeping',
  'Payroll',
  'Tax Planning',
  'ERC Tax Credit Consulting',
];

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [serviceFilter, setServiceFilter] = useState<string>('All');

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((item) => {
      if (
        statusFilter !== 'All' &&
        (item.status || 'New').toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        serviceFilter !== 'All' &&
        !item.services?.some((s) => s.toLowerCase().includes(serviceFilter.toLowerCase()))
      ) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matches =
          item.clientName?.toLowerCase().includes(q) ||
          item.email?.toLowerCase().includes(q) ||
          item.phone?.toLowerCase().includes(q) ||
          item.notes?.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [submissions, statusFilter, serviceFilter, searchQuery]);

  const fetchData = async () => {
    try {
      setIsRefreshing(true);
      const data = await SubmissionsService.getSubmissions();
      setSubmissions(data);
    } catch (err) {
      console.error('Error fetching submissions:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateStatus = async (id: string, status: SubmissionStatus, staffNote?: string) => {
    try {
      await SubmissionsService.updateSubmission(id, { status, staffNote });
      setSubmissions((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status, staffNote } : item))
      );
      if (selectedSubmission && selectedSubmission.id === id) {
        setSelectedSubmission((prev) => (prev ? { ...prev, status, staffNote } : null));
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    try {
      await SubmissionsService.deleteSubmission(id);
      setSubmissions((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error('Error deleting submission:', err);
    }
  };

  const handleAddSubmission = async (newItem: Partial<Submission>) => {
    try {
      const created = await SubmissionsService.createSubmission(newItem);
      setSubmissions((prev) => [created, ...prev]);
    } catch (err) {
      console.error('Error creating submission:', err);
    }
  };

  // Export CSV logic
  const handleExportCSV = (exportItems?: Submission[]) => {
    const items = exportItems && exportItems.length > 0 ? exportItems : submissions;
    if (!items || items.length === 0) {
      alert('No data to export');
      return;
    }

    const headers = [
      'ID',
      'Client Name',
      'Email',
      'Phone',
      'Status',
      'Services',
      'Scheduled Date',
      'Scheduled Time',
      'Lead Source',
      'Notes',
      'Created At',
    ];

    const rows = items.map((s) => [
      `"${s.id || ''}"`,
      `"${s.clientName || ''}"`,
      `"${s.email || ''}"`,
      `"${s.phone || ''}"`,
      `"${s.status || ''}"`,
      `"${(s.services || []).join(', ')}"`,
      `"${s.scheduledDate || ''}"`,
      `"${s.scheduledTime || ''}"`,
      `"${s.leadSource || ''}"`,
      `"${(s.notes || '').replace(/"/g, '""')}"`,
      `"${s.createdAt || ''}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ananya_submissions_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status?: string) => {
    switch (status?.toLowerCase()) {
      case 'new':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'in progress':
        return 'bg-brand-primary/10 text-brand-primary border-brand-primary/20';
      case 'contacted':
        return 'bg-brand-secondary/10 text-brand-blue-dark border-brand-secondary/20';
      case 'completed':
        return 'badge-verified';
      default:
        return 'bg-bg-subtle text-text-mid border-border-subtle';
    }
  };

  // Define columns cleanly
  const columns: Column<Submission>[] = [
    {
      key: 'clientName',
      header: 'Client',
      cell: (item) => (
        <div className="flex items-center gap-3 min-w-[180px]">
          <div className="w-9 h-9 rounded-sm bg-brand-primary text-white flex items-center justify-center font-medium text-sm shrink-0 shadow-xs">
            {item.clientName?.[0]?.toUpperCase() || 'C'}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-text-dark group-hover:text-brand-primary transition-colors truncate max-w-[170px]">
              {item.clientName}
            </div>
            <div className="text-xs text-text-mid mt-0.5 whitespace-nowrap">
              {new Date(item.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      cell: (item) => (
        <div className="flex flex-col gap-1 max-w-[230px]" onClick={(e) => e.stopPropagation()}>
          <a
            href={`mailto:${item.email}`}
            className="text-xs font-medium text-text-dark hover:text-brand-primary flex items-center gap-1.5 hover:underline truncate"
            title={item.email}
          >
            <Mail className="w-3.5 h-3.5 text-brand-primary shrink-0" />
            <span className="truncate">{item.email}</span>
          </a>
          <a
            href={`tel:${item.phone}`}
            className="text-xs text-text-mid hover:text-brand-primary flex items-center gap-1.5 whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5 text-text-mid shrink-0" />
            <span>{item.phone}</span>
          </a>
        </div>
      ),
    },
    {
      key: 'services',
      header: 'Services',
      cell: (item) => {
        const services = item.services && item.services.length > 0 ? item.services : ['General'];
        const visible = services.slice(0, 2);
        const extra = services.length - visible.length;
        return (
          <div className="flex items-center gap-1 whitespace-nowrap">
            {visible.map((srv, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-sm bg-bg-light border border-border-subtle text-text-dark text-[11px] max-w-[130px] truncate"
                title={srv}
              >
                {srv}
              </span>
            ))}
            {extra > 0 && (
              <span
                className="px-1.5 py-0.5 rounded-sm bg-brand-primary/10 text-brand-primary text-[10px] font-medium"
                title={services.slice(2).join(', ')}
              >
                +{extra}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'schedule',
      header: 'Schedule',
      cell: (item) =>
        item.scheduledDate && item.scheduledDate !== 'Not Scheduled' ? (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Calendar className="w-3.5 h-3.5 text-brand-primary shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs font-medium text-text-dark leading-tight">
                {item.scheduledDate}
              </span>
              {item.scheduledTime && (
                <span className="text-[11px] text-text-light tabular-nums leading-tight mt-0.5">
                  {item.scheduledTime}
                </span>
              )}
            </div>
          </div>
        ) : (
          <span className="px-2 py-0.5 rounded-sm bg-bg-subtle text-text-light text-[11px] whitespace-nowrap">
            Direct Message
          </span>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (item) => (
        <div onClick={(e) => e.stopPropagation()}>
          <select
            value={item.status || 'New'}
            onChange={(e) => handleUpdateStatus(item.id, e.target.value as SubmissionStatus)}
            className={`px-2.5 py-1 rounded-sm text-xs font-medium border cursor-pointer focus:outline-none transition-all ${getStatusBadge(
              item.status
            )}`}
          >
            <option value="New">New</option>
            <option value="In Progress">In Progress</option>
            <option value="Contacted">Contacted</option>
            <option value="Completed">Completed</option>
            <option value="Archived">Archived</option>
          </select>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (item) => (
        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setSelectedSubmission(item)}
            type="button"
            className="p-1.5 rounded-sm bg-brand-primary/10 text-brand-primary border border-brand-primary/20 hover:bg-brand-primary hover:text-white transition-all cursor-pointer"
            title="View Full Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              if (confirm(`Delete submission from ${item.clientName}?`)) {
                handleDeleteSubmission(item.id);
              }
            }}
            type="button"
            className="p-1.5 rounded-sm bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white transition-all cursor-pointer"
            title="Delete record"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const totalCount = submissions.length;
  const newCount = submissions.filter((s) => (s.status || '').toLowerCase() === 'new').length;
  const scheduledCount = submissions.filter(
    (s) => s.scheduledDate && s.scheduledDate !== 'Not Scheduled'
  ).length;
  const completedCount = submissions.filter(
    (s) => (s.status || '').toLowerCase() === 'completed'
  ).length;

  const stats = [
    {
      label: 'Total Inquiries',
      value: totalCount,
      icon: Inbox,
      iconBg: 'bg-brand-primary/10 text-brand-primary',
    },
    {
      label: 'New / Unread',
      value: newCount,
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Scheduled Slots',
      value: scheduledCount,
      icon: CalendarCheck,
      iconBg: 'bg-brand-accent/10 text-brand-accent',
    },
    {
      label: 'Completed',
      value: completedCount,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-700',
    },
  ];

  return (
    <AdminLayout
      title="Form Submissions & Consultation Bookings"
      onRefresh={fetchData}
      isRefreshing={isRefreshing}
    >
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-medium text-text-dark font-heading">All Client Form Submissions</h2>
            <p className="text-xs text-text-light mt-0.5">
              View, filter, manage pipeline status, and inspect full appointment questionnaires.
            </p>
          </div>
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              onClick={() => handleExportCSV()}
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-white hover:bg-bg-light text-text-dark text-xs font-medium border border-border-subtle shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-text-light" /> Export CSV
            </button>
            <button
              onClick={() => setShowNewModal(true)}
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New Inquiry
            </button>
          </div>
        </div>

        {/* Submission Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-white rounded-sm border border-border-subtle shadow-xs hover:shadow-sm transition-all p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-[11px] font-medium text-text-light uppercase tracking-wider">
                    {stat.label}
                  </p>
                  <p className="text-2xl font-medium text-text-dark mt-1 tabular-nums">
                    {stat.value}
                  </p>
                </div>
                <div className={`w-10 h-10 rounded-sm flex items-center justify-center shrink-0 ${stat.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* External Search & Filters Bar */}
        <div className="bg-white rounded-sm border border-border-subtle shadow-xs p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-light absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by client name, email, phone, or notes..."
              className="w-full pl-9 pr-4 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs text-text-dark focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-text-light whitespace-nowrap">
                Status:
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:bg-white focus:border-brand-primary cursor-pointer"
              >
                {SUBMISSION_STATUSES.map((st) => {
                  const count =
                    st === 'All'
                      ? submissions.length
                      : submissions.filter(
                          (s) => (s.status || 'New').toLowerCase() === st.toLowerCase()
                        ).length;
                  return (
                    <option key={st} value={st}>
                      {st} ({count})
                    </option>
                  );
                })}
              </select>
            </div>

            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:bg-white focus:border-brand-primary cursor-pointer"
            >
              {SERVICE_OPTIONS.map((srv) => (
                <option key={srv} value={srv}>
                  {srv === 'All' ? 'All Services' : srv}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* DataTable (Table & Pagination Only) */}
        <DataTable
          data={filteredSubmissions}
          columns={columns}
          getRowId={(item) => item.id}
          searchable={false}
          onRowClick={(item) => setSelectedSubmission(item)}
          enablePagination={true}
          defaultPageSize={10}
          emptyMessage="No submissions match your filters"
          emptySubtext="Try clearing search or changing status filters."
          footerLabel="Ananya Tax Co • Client Submissions"
        />
      </div>

      {selectedSubmission && (
        <SubmissionDetailModal
          submission={selectedSubmission}
          onClose={() => setSelectedSubmission(null)}
          onUpdateStatus={handleUpdateStatus}
          onDelete={handleDeleteSubmission}
        />
      )}

      {showNewModal && (
        <NewSubmissionModal
          onClose={() => setShowNewModal(false)}
          onAdd={handleAddSubmission}
        />
      )}
    </AdminLayout>
  );
}
