import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import { SubmissionsService } from '@/services/submissions.service';
import { Submission } from '@/types';
import {
  Briefcase,
  User,
  Building2,
  BookOpen,
  Receipt,
  ShieldAlert,
  TrendingUp,
  Sparkles,
  Layers,
  FileCheck,
  RefreshCw,
  FileX,
  Search,
  Plus,
  X,
  CheckCircle2,
  Eye,
  Trash2,
  LucideIcon,
} from 'lucide-react';

interface SubServiceItem {
  title: string;
  formCode?: string;
}

interface AdminServiceItem {
  id: string;
  category: 'tax' | 'bookkeeping' | 'advisory' | 'forms';
  title: string;
  badge: string;
  shortDesc: string;
  active: boolean;
  icon: LucideIcon;
  subServices: SubServiceItem[];
}

const INITIAL_SERVICES: AdminServiceItem[] = [
  {
    id: 'individual-tax',
    category: 'tax',
    title: 'Individual Tax Services',
    badge: 'Popular',
    shortDesc:
      'Complete Federal & State tax return preparation, itemized deduction optimization, and maximum refund guarantee for individuals.',
    active: true,
    icon: User,
    subServices: [
      { title: 'FBAR & FATCA Compliance', formCode: 'FinCEN Form 114 & 8938' },
      { title: 'ITIN Application & Renewal', formCode: 'IRS Form W-7' },
      { title: 'W-4 Tax Withholding Optimization', formCode: 'IRS Form W-4' },
      { title: 'Form 4868 Tax Extension Filing', formCode: 'IRS Form 4868' },
      { title: 'Federal & State Tax Return Filing', formCode: 'IRS Form 1040' },
      { title: 'Amended Tax Returns', formCode: 'IRS Form 1040-X' },
    ],
  },
  {
    id: 'business-tax',
    category: 'tax',
    title: 'Business Tax Services',
    badge: 'Core Service',
    shortDesc:
      'Comprehensive business tax return filings for Sole Proprietorships, Partnerships, S-Corps, C-Corps, and multi-state entities.',
    active: true,
    icon: Building2,
    subServices: [
      { title: 'S-Corp & C-Corp Filings', formCode: 'Form 1120-S & 1120' },
      { title: 'Partnership Tax Returns', formCode: 'Form 1065 & K-1' },
      { title: 'Multi-State Business Returns' },
    ],
  },
  {
    id: 'accounting-bookkeeping',
    category: 'bookkeeping',
    title: 'Accounting & Bookkeeping',
    badge: 'Featured',
    shortDesc:
      'Full-service monthly bookkeeping, bank reconciliations, ledger categorization, and executive P&L and Balance Sheet financial reports.',
    active: true,
    icon: BookOpen,
    subServices: [
      { title: 'Monthly Bank Reconciliations' },
      { title: 'General Ledger & P&L Reporting' },
      { title: 'Balance Sheet & Cash Flow Statements' },
    ],
  },
  {
    id: 'payroll-services',
    category: 'bookkeeping',
    title: 'Payroll Services',
    badge: 'Automated',
    shortDesc:
      'End-to-end payroll processing, automated direct deposits, employee tax withholdings, and quarterly/annual tax filings.',
    active: true,
    icon: Receipt,
    subServices: [
      { title: 'Quarterly Payroll Tax Filings', formCode: 'Form 941 & 940' },
      { title: 'Automated Direct Deposits' },
      { title: 'Year-End W-2 & 1099 Processing' },
    ],
  },
  {
    id: 'irs-audits',
    category: 'advisory',
    title: 'IRS Audits & Compliance',
    badge: 'Protection',
    shortDesc:
      'Professional audit representation, IRS notices resolution, tax debt negotiations, penalty abatement, and compliance restoration.',
    active: true,
    icon: ShieldAlert,
    subServices: [
      { title: 'IRS Notice & Letter Resolution' },
      { title: 'Audit Representation & Appeals' },
      { title: 'Penalty Abatement & Payment Plans' },
    ],
  },
  {
    id: 'outsourcing-services',
    category: 'bookkeeping',
    title: 'Outsourcing Services',
    badge: 'Scalable',
    shortDesc:
      'Dedicated virtual CFO, outsourced accounting team, back-office bookkeeping, and custom financial operations management.',
    active: true,
    icon: Briefcase,
    subServices: [
      { title: 'Virtual CFO Advisory' },
      { title: 'Dedicated Back-Office Accounting' },
      { title: 'AP / AR Operations Management' },
    ],
  },
  {
    id: 'tax-strategy',
    category: 'advisory',
    title: 'Tax Strategy & Session',
    badge: 'High ROI',
    shortDesc:
      'Proactive 1-on-1 tax planning sessions, legal tax minimization strategies, entity structure optimization, and wealth preservation.',
    active: true,
    icon: TrendingUp,
    subServices: [
      { title: '1-on-1 CPA Tax Planning' },
      { title: 'Entity Structure Optimization' },
      { title: 'Quarterly Estimated Tax Strategy' },
    ],
  },
  {
    id: 'individual-specialized',
    category: 'tax',
    title: 'Individual Specialized Services',
    badge: 'Bespoke',
    shortDesc:
      'Customized specialized tax solutions for high net worth individuals, foreign asset holders (FBAR/FATCA), ITIN applicants, and Form 4868 extensions.',
    active: true,
    icon: Sparkles,
    subServices: [
      { title: 'FBAR & FATCA Compliance', formCode: 'FinCEN 114 & 8938' },
      { title: 'ITIN Certifying Agent (CAA)', formCode: 'IRS Form W-7' },
      { title: 'W-4 & Extension Filings', formCode: 'Form W-4 & 4868' },
    ],
  },
  {
    id: 'business-specialized',
    category: 'tax',
    title: 'Business Specialized Services',
    badge: 'Advanced',
    shortDesc:
      'Tailored business compliance covering State Franchise Tax, Sales Tax filings, W-9 assistance, 1099-NEC & W-2 filings, and FinCEN BOIR reporting.',
    active: true,
    icon: Layers,
    subServices: [
      { title: 'Franchise Tax & Annual Reports' },
      { title: 'Sales & Use Tax Multi-State Nexus' },
      { title: '1099-NEC, W-2 & FinCEN BOIR' },
    ],
  },
  {
    id: 'llc-registration',
    category: 'forms',
    title: 'Forms & LLC Registration',
    badge: 'Turnkey',
    shortDesc:
      'Comprehensive business formation and entity registration services covering Single-Member LLCs, S-Corps, C-Corps, and Trusts & Non-Profits.',
    active: true,
    icon: FileCheck,
    subServices: [
      { title: 'Single-Member LLC Registration' },
      { title: 'S-Corporation Election', formCode: 'Form 2553' },
      { title: 'C-Corporation & Trust Formation' },
    ],
  },
  {
    id: 'llc-reactivation',
    category: 'forms',
    title: 'Forms & LLC Reactivation',
    badge: 'Restoration',
    shortDesc:
      'Reinstate administratively dissolved LLCs, clear backlogged annual reports, resolve state tax holds, and restore good standing.',
    active: true,
    icon: RefreshCw,
    subServices: [
      { title: 'State Good Standing Reinstatement' },
      { title: 'Backlogged Annual Report Filings' },
    ],
  },
  {
    id: 'llc-closure',
    category: 'forms',
    title: 'Forms & LLC Closure',
    badge: 'Clean Exit',
    shortDesc:
      'Complete LLC dissolution filings, final business tax returns, state tax clearances, and complete liability release forms.',
    active: true,
    icon: FileX,
    subServices: [
      { title: 'Articles of Dissolution Filing' },
      { title: 'Final Tax Return & State Clearance' },
    ],
  },
];

const CATEGORY_FILTERS = [
  { key: 'All', label: 'All Categories' },
  { key: 'tax', label: 'Tax Services' },
  { key: 'bookkeeping', label: 'Bookkeeping & Payroll' },
  { key: 'advisory', label: 'Advisory & Audits' },
  { key: 'forms', label: 'Forms & LLC' },
];

export default function ServicesPage() {
  const [services, setServices] = useState<AdminServiceItem[]>(INITIAL_SERVICES);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedService, setSelectedService] = useState<AdminServiceItem | null>(null);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newCategory, setNewCategory] = useState<AdminServiceItem['category']>('tax');
  const [newBadge, setNewBadge] = useState<string>('Custom');
  const [newDesc, setNewDesc] = useState<string>('');

  useEffect(() => {
    SubmissionsService.getSubmissions()
      .then((data) => setSubmissions(data))
      .catch(() => {});
  }, []);

  const filteredServices = useMemo(() => {
    return services.filter((srv) => {
      if (categoryFilter !== 'All' && srv.category !== categoryFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matches =
          srv.title.toLowerCase().includes(q) ||
          srv.shortDesc.toLowerCase().includes(q) ||
          srv.badge.toLowerCase().includes(q) ||
          srv.subServices.some(
            (sub) =>
              sub.title.toLowerCase().includes(q) ||
              (sub.formCode?.toLowerCase().includes(q) ?? false)
          );
        if (!matches) return false;
      }
      return true;
    });
  }, [services, categoryFilter, searchQuery]);

  const toggleServiceActive = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s))
    );
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: AdminServiceItem = {
      id: `custom-${Date.now()}`,
      category: newCategory,
      title: newTitle.trim(),
      badge: newBadge.trim() || 'Custom',
      shortDesc: newDesc.trim() || 'Custom CPA & accounting service offering.',
      active: true,
      icon: Briefcase,
      subServices: [],
    };
    setServices((prev) => [item, ...prev]);
    setNewTitle('');
    setNewBadge('Custom');
    setNewDesc('');
    setShowAddModal(false);
  };

  const getInquiryCount = (title: string) => {
    const keyword = title.toLowerCase().split(' ')[0];
    return submissions.filter((s) =>
      s.services?.some((srv) => srv.toLowerCase().includes(keyword))
    ).length;
  };

  const handleDeleteService = (id: string) => {
    setServices((prev) => prev.filter((s) => s.id !== id));
    if (selectedService?.id === id) setSelectedService(null);
  };

  const getCategoryLabel = (cat: AdminServiceItem['category']) => {
    switch (cat) {
      case 'tax':
        return 'Tax';
      case 'bookkeeping':
        return 'Bookkeeping';
      case 'advisory':
        return 'Advisory';
      case 'forms':
        return 'Forms & LLC';
    }
  };

  const columns: Column<AdminServiceItem>[] = [
    {
      key: 'title',
      header: 'Service',
      cell: (srv) => {
        const Icon = srv.icon;
        return (
          <div className="flex items-center gap-3 min-w-[210px]">
            <div className="w-9 h-9 rounded-sm bg-brand-primary text-white flex items-center justify-center shrink-0 shadow-xs">
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-text-dark truncate max-w-[210px]">
                {srv.title}
              </div>
              <p className="text-xs text-text-mid truncate max-w-[230px] mt-0.5">
                {srv.shortDesc}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'category',
      header: 'Category',
      cell: (srv) => (
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="px-2.5 py-0.5 rounded-sm bg-bg-light border border-border-subtle text-text-dark text-xs font-medium">
            {getCategoryLabel(srv.category)}
          </span>
          <span className="px-2 py-0.5 rounded-sm bg-brand-primary/10 text-brand-primary text-[11px] font-medium">
            {srv.badge}
          </span>
        </div>
      ),
    },
    {
      key: 'subServices',
      header: 'Forms & Sub-Services',
      cell: (srv) => {
        if (srv.subServices.length === 0) {
          return <span className="text-xs text-text-light">—</span>;
        }
        const visible = srv.subServices.slice(0, 2);
        const extra = srv.subServices.length - visible.length;
        return (
          <div className="flex items-center gap-1 whitespace-nowrap">
            {visible.map((sub, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-sm bg-bg-light border border-border-subtle text-text-dark text-[11px] max-w-[140px] truncate"
                title={sub.title}
              >
                {sub.formCode || sub.title}
              </span>
            ))}
            {extra > 0 && (
              <span className="px-1.5 py-0.5 rounded-sm bg-brand-accent/10 text-brand-accent text-[10px] font-medium">
                +{extra}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'inquiries',
      header: 'Inquiries',
      cell: (srv) => {
        const count = getInquiryCount(srv.title);
        return (
          <span className="text-xs font-medium text-text-dark tabular-nums whitespace-nowrap">
            {count}
          </span>
        );
      },
    },
    {
      key: 'active',
      header: 'Status',
      cell: (srv) => (
        <button
          type="button"
          onClick={(e) => toggleServiceActive(srv.id, e)}
          className={`px-2.5 py-1 rounded-sm text-xs font-medium border cursor-pointer transition-colors whitespace-nowrap ${
            srv.active
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              : 'bg-bg-subtle text-text-mid border-border-subtle hover:bg-slate-200'
          }`}
        >
          {srv.active ? 'Active' : 'Paused'}
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (srv) => (
        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setSelectedService(srv)}
            title="View Service Details"
            className="p-1.5 rounded-sm bg-brand-primary/10 text-brand-primary border border-brand-primary/20 hover:bg-brand-primary hover:text-white transition-all cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirm(`Remove "${srv.title}" from catalog?`)) {
                handleDeleteService(srv.id);
              }
            }}
            title="Delete Service"
            className="p-1.5 rounded-sm bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white transition-all cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout title="Services Catalog">
      <div className="space-y-5">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-medium text-text-dark font-heading">
              Ananya Tax Co Services
            </h2>
            <p className="text-xs text-text-light mt-0.5">
              Manage tax, bookkeeping, payroll, advisory, and LLC formation offerings synced with the website.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" /> Add Service
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Total Services',
              value: services.length,
              icon: Briefcase,
              iconBg: 'bg-brand-primary/10 text-brand-primary',
            },
            {
              label: 'Tax Services',
              value: services.filter((s) => s.category === 'tax').length,
              icon: FileCheck,
              iconBg: 'bg-brand-accent/10 text-brand-accent',
            },
            {
              label: 'Bookkeeping & Payroll',
              value: services.filter((s) => s.category === 'bookkeeping').length,
              icon: BookOpen,
              iconBg: 'bg-amber-50 text-amber-700',
            },
            {
              label: 'Active Offerings',
              value: services.filter((s) => s.active).length,
              icon: CheckCircle2,
              iconBg: 'bg-emerald-50 text-emerald-700',
            },
          ].map((stat) => {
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

        {/* External Search & Category Filter Bar */}
        <div className="bg-white rounded-sm border border-border-subtle shadow-xs p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-light absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search services, IRS forms (1040, W-7, 1120-S), or descriptions..."
              className="w-full pl-9 pr-4 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs text-text-dark focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-text-light whitespace-nowrap">
              Category:
            </span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:bg-white focus:border-brand-primary cursor-pointer"
            >
              {CATEGORY_FILTERS.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* DataTable (Table & Pagination Only) */}
        <DataTable
          data={filteredServices}
          columns={columns}
          getRowId={(srv) => srv.id}
          searchable={false}
          onRowClick={(srv) => setSelectedService(srv)}
          enablePagination={true}
          defaultPageSize={10}
          emptyMessage="No services match your search"
          emptySubtext="Try adjusting your search query or category filter."
          footerLabel="Ananya Tax Co • Services Catalog"
        />
      </div>

      {/* Service Detail Modal */}
      {selectedService && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="bg-white rounded-sm max-w-lg w-full p-6 shadow-2xl border border-border-subtle space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-3">
              <div>
                <span className="text-[10px] px-2 py-0.5 rounded-sm bg-brand-primary/10 text-brand-primary font-medium uppercase tracking-wider">
                  {getCategoryLabel(selectedService.category)} • {selectedService.badge}
                </span>
                <h3 className="text-base font-medium text-text-dark mt-1.5 font-heading">
                  {selectedService.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="p-1 text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-text-mid leading-relaxed">
              {selectedService.shortDesc}
            </p>

            {selectedService.subServices.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-text-dark">Included Sub-Services &amp; Forms</p>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {selectedService.subServices.map((sub, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-sm bg-bg-light border border-border-subtle flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-medium text-text-dark">{sub.title}</span>
                      {sub.formCode && (
                        <span className="text-[11px] text-brand-primary bg-brand-primary/10 px-2 py-0.5 rounded-sm shrink-0">
                          {sub.formCode}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="px-4 py-2 rounded-sm bg-bg-light hover:bg-bg-subtle border border-border-subtle text-xs font-medium text-text-dark cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Service Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handleAddService}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-sm max-w-md w-full p-6 shadow-2xl border border-border-subtle space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="text-sm font-medium text-text-dark font-heading">Add New Service</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-text-mid font-medium mb-1">Service Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. R&D Tax Credit Advisory"
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-mid font-medium mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as AdminServiceItem['category'])}
                    className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
                  >
                    <option value="tax">Tax Services</option>
                    <option value="bookkeeping">Bookkeeping &amp; Payroll</option>
                    <option value="advisory">Advisory &amp; Audits</option>
                    <option value="forms">Forms &amp; LLC</option>
                  </select>
                </div>
                <div>
                  <label className="block text-text-mid font-medium mb-1">Badge</label>
                  <input
                    type="text"
                    value={newBadge}
                    onChange={(e) => setNewBadge(e.target.value)}
                    placeholder="e.g. Popular"
                    className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-text-mid font-medium mb-1">Description</label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Brief summary of what this service covers..."
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-sm text-xs font-medium text-text-mid hover:bg-bg-light cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium cursor-pointer"
              >
                Save Service
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
