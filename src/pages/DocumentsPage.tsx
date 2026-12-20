import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import { UserDocument } from '@/types';
import { API_BASE_URL } from '@/services/api.config';
import { DocumentsService } from '@/services/documents.service';
import {
  FileText,
  Download,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  User,
  AlertCircle,
  FileCheck,
  FolderOpen
} from 'lucide-react';

const STATUS_FILTERS = ['All', 'Pending Review', 'Approved', 'Rejected'];

const CATEGORY_FILTERS = [
  'All',
  'W2-Wage Income',
  'Prior year Tax Return Copy',
  '1099-INT - Interest Income',
  '1099-DIV - Dividend Income',
  '1099-MISC - Business Income',
  '1099-B - Sale of Shares Statement',
  '1098 - Home Mortgage Interest',
  '1098-E - Student Loan Interest',
  'Personal Identification Document of Tax Payer',
  'Others',
];

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<UserDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [reviewNoteModal, setReviewNoteModal] = useState<{ id: string; status: 'Approved' | 'Rejected'; note: string } | null>(null);

  const fetchDocuments = async () => {
    try {
      setIsRefreshing(true);
      const result = await DocumentsService.getDocuments();
      setDocuments(result.data);
    } catch (err) {
      console.error('Error fetching documents:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  // Update status handler
  const handleUpdateStatus = async (id: string, status: 'Pending Review' | 'Approved' | 'Rejected', reviewNotes?: string) => {
    try {
      await DocumentsService.updateDocumentStatus(id, status, reviewNotes);
      setDocuments((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status, reviewNotes: reviewNotes || item.reviewNotes } : item))
      );
      setReviewNoteModal(null);
    } catch (err) {
      console.error('Error updating document status:', err);
    }
  };

  // Delete document handler
  const handleDeleteDocument = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document submission?')) return;
    try {
      await DocumentsService.deleteDocument(id);
      setDocuments((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error('Error deleting document:', err);
    }
  };

  // Resolve file link
  const getDownloadUrl = (path?: string) => {
    if (!path) return '#';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    const base = API_BASE_URL.replace(/\/api\/?$/, '');
    return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  // Normalize documents status so pending reviews are consistently labeled
  const normalizedDocuments = useMemo(() => {
    return documents.map((d) => ({
      ...d,
      status: (d.status || 'Pending Review') as any,
    }));
  }, [documents]);

  // Statistics
  const stats = useMemo(() => {
    const total = documents.length;
    const pending = documents.filter((d) => !d.status || d.status === 'Pending Review').length;
    const approved = documents.filter((d) => d.status === 'Approved').length;
    const rejected = documents.filter((d) => d.status === 'Rejected').length;
    return { total, pending, approved, rejected };
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    return normalizedDocuments.filter((doc) => {
      if (
        statusFilter !== 'All' &&
        (doc.status || 'Pending Review').toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        categoryFilter !== 'All' &&
        !(doc.documentType?.toLowerCase().includes(categoryFilter.toLowerCase()) ?? false)
      ) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matches =
          (doc.fileName?.toLowerCase().includes(q) ?? false) ||
          (doc.documentType?.toLowerCase().includes(q) ?? false) ||
          (doc.person?.toLowerCase().includes(q) ?? false) ||
          (doc.user?.fullName?.toLowerCase().includes(q) ?? false) ||
          (doc.user?.email?.toLowerCase().includes(q) ?? false);
        if (!matches) return false;
      }
      return true;
    });
  }, [normalizedDocuments, statusFilter, categoryFilter, searchQuery]);

  // Table columns definition
  const columns: Column<UserDocument>[] = [
    {
      key: 'user',
      header: 'Client',
      cell: (doc) => (
        <div className="flex items-center gap-3 min-w-[175px]">
          <div className="w-9 h-9 rounded-sm bg-brand-primary text-white flex items-center justify-center font-medium text-sm shrink-0 shadow-xs">
            {doc.user?.fullName?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-text-dark truncate max-w-[165px]">
              {doc.user?.fullName || 'Portal User'}
            </div>
            <div className="text-xs text-text-mid truncate max-w-[165px] mt-0.5">
              {doc.user?.email || 'N/A'}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'documentType',
      header: 'Document Type',
      cell: (doc) => (
        <span className="font-medium text-brand-accent bg-brand-accent/10 border border-brand-accent/20 px-2.5 py-1 rounded-sm text-xs whitespace-nowrap inline-block max-w-[190px] truncate" title={doc.documentType}>
          {doc.documentType}
        </span>
      ),
    },
    {
      key: 'person',
      header: 'Person',
      cell: (doc) => (
        <span className="font-medium text-text-dark bg-bg-light border border-border-subtle px-2.5 py-1 rounded-sm text-xs whitespace-nowrap">
          {doc.person}
        </span>
      ),
    },
    {
      key: 'fileName',
      header: 'File Name & Size',
      cell: (doc) => (
        <div className="min-w-[150px]">
          <div className="text-xs font-medium text-text-dark truncate max-w-[200px]" title={doc.fileName}>
            {doc.fileName}
          </div>
          <div className="text-[11px] text-text-mid font-mono mt-0.5">
            {(doc.fileSize / 1024).toFixed(1)} KB
          </div>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Upload Date',
      cell: (doc) => (
        <span className="text-text-mid font-medium text-xs whitespace-nowrap">
          {new Date(doc.createdAt).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Review Status',
      cell: (doc) => (
        <div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-medium border whitespace-nowrap ${
              doc.status === 'Approved'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : doc.status === 'Rejected'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-brand-primary/10 text-brand-primary border-brand-primary/25'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                doc.status === 'Approved'
                  ? 'bg-emerald-500'
                  : doc.status === 'Rejected'
                  ? 'bg-rose-500'
                  : 'bg-brand-primary'
              }`}
            />
            {doc.status || 'Pending Review'}
          </span>
          {doc.reviewNotes && (
            <p className="text-[11px] text-text-mid mt-0.5 truncate max-w-[160px]" title={doc.reviewNotes}>
              Note: {doc.reviewNotes}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (doc) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => handleUpdateStatus(doc.id, 'Approved')}
            title="Approve Document"
            type="button"
            className="p-1.5 rounded-sm bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-600 hover:text-white transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>

          <button
            onClick={() => setReviewNoteModal({ id: doc.id, status: 'Rejected', note: doc.reviewNotes || '' })}
            title="Reject & Add Note"
            type="button"
            className="p-1.5 rounded-sm bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white transition-all cursor-pointer"
          >
            <XCircle className="w-4 h-4" />
          </button>

          <a
            href={getDownloadUrl(doc.fileUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-sm bg-brand-accent/10 text-brand-accent border border-brand-accent/20 hover:bg-brand-accent hover:text-white transition-all inline-block"
            title="Download / View File"
          >
            <Download className="w-4 h-4" />
          </a>

          <button
            onClick={() => handleDeleteDocument(doc.id)}
            title="Delete Record"
            type="button"
            className="p-1.5 rounded-sm bg-bg-light text-text-mid border border-border-subtle hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-all cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const statCards = [
    {
      label: 'Total Uploaded',
      value: stats.total,
      icon: FileText,
      iconBg: 'bg-brand-primary/10 text-brand-primary',
    },
    {
      label: 'Pending Review',
      value: stats.pending,
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Approved',
      value: stats.approved,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Needs Resubmission',
      value: stats.rejected,
      icon: XCircle,
      iconBg: 'bg-rose-50 text-rose-700',
    },
  ];

  return (
    <AdminLayout title="Tax Document Submissions" onRefresh={fetchDocuments} isRefreshing={isRefreshing}>
      <div className="space-y-5">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-medium text-text-dark font-heading">
              User Tax Document Submissions
            </h2>
            <p className="text-xs text-text-light mt-0.5">
              Review, verify, and approve IRS tax forms (W-2, 1099, 1098, identity files) uploaded by registered portal clients.
            </p>
          </div>
          <button
            onClick={fetchDocuments}
            disabled={isRefreshing}
            type="button"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-white hover:bg-bg-light text-text-dark text-xs font-medium border border-border-subtle shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-brand-primary' : 'text-text-light'}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh List'}</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat) => {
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
              placeholder="Search by client, file name, document type, or person..."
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
                {STATUS_FILTERS.map((st) => {
                  const count =
                    st === 'All'
                      ? normalizedDocuments.length
                      : normalizedDocuments.filter(
                          (d) => (d.status || 'Pending Review').toLowerCase() === st.toLowerCase()
                        ).length;
                  return (
                    <option key={st} value={st}>
                      {st} ({count})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-text-light whitespace-nowrap">
                Category:
              </span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:bg-white focus:border-brand-primary cursor-pointer max-w-[210px]"
              >
                {CATEGORY_FILTERS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* DataTable (Table & Pagination Only) */}
        <DataTable
          data={filteredDocuments}
          columns={columns}
          getRowId={(doc) => doc.id}
          searchable={false}
          enablePagination={true}
          defaultPageSize={10}
          emptyMessage="No document submissions found"
          emptySubtext="Try adjusting your search terms or category filter."
          footerLabel="Ananya Tax Co • Tax Documents"
        />

        {/* Modal to add Reject / Review Note */}
        {reviewNoteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white rounded-sm max-w-md w-full p-6 shadow-2xl border border-border-subtle space-y-4">
              <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                <h3 className="font-medium text-sm text-text-dark">Add Review Feedback</h3>
                <button onClick={() => setReviewNoteModal(null)} className="text-text-light hover:text-text-dark cursor-pointer">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-text-mid">
                Provide a reason or instructions for the client regarding why this document is rejected or needs re-upload.
              </p>
              <textarea
                rows={3}
                value={reviewNoteModal.note}
                onChange={(e) => setReviewNoteModal({ ...reviewNoteModal, note: e.target.value })}
                placeholder="e.g. Missing Box 12 codes, illegible scan, requires W-2 from employer..."
                className="w-full p-3 rounded-sm border border-border-subtle text-xs font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewNoteModal(null)}
                  className="px-4 py-2 rounded-sm text-xs font-medium text-text-mid hover:bg-bg-light cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(reviewNoteModal.id, reviewNoteModal.status, reviewNoteModal.note)}
                  className="px-4 py-2 rounded-sm text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer"
                >
                  Save &amp; Reject
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
