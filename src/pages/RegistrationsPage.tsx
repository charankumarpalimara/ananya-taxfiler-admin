import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import NewRegistrationModal from '@/components/NewRegistrationModal';
import { Registration, PortalStatus } from '@/types';
import { RegistrationsService } from '@/services/registrations.service';
import { Download, Trash2, UserPlus, UserCheck, Users, Clock, ShieldCheck, Search, Mail, Phone } from 'lucide-react';

const STATUS_FILTERS: string[] = ['All', 'Verified', 'Pending Review', 'Active', 'Suspended'];

export default function RegistrationsPage() {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((reg) => {
      if (
        statusFilter !== 'All' &&
        (reg.portalStatus || 'Pending Review').toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matches =
          reg.fullName?.toLowerCase().includes(q) ||
          reg.email?.toLowerCase().includes(q) ||
          reg.phone?.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [registrations, statusFilter, searchQuery]);

  const fetchRegistrations = async () => {
    try {
      setIsRefreshing(true);
      const data = await RegistrationsService.getRegistrations();
      setRegistrations(data);
    } catch (err) {
      console.error('Error fetching registrations:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const handleUpdateStatus = async (id: string, status: PortalStatus) => {
    try {
      await RegistrationsService.updateRegistrationStatus(id, status);
      setRegistrations((prev) =>
        prev.map((item) => (item.id === id ? { ...item, portalStatus: status } : item))
      );
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const handleDeleteRegistration = async (id: string) => {
    try {
      await RegistrationsService.deleteRegistration(id);
      setRegistrations((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error('Error deleting registration:', err);
    }
  };

  const handleAddRegistration = async (newItem: Partial<Registration>) => {
    try {
      const created = await RegistrationsService.createRegistration(newItem);
      setRegistrations((prev) => [created, ...prev]);
    } catch (err) {
      console.error('Error adding registration:', err);
    }
  };

  // Dynamic Export CSV handler
  const handleExportCSV = (exportItems?: Registration[]) => {
    const items = exportItems && exportItems.length > 0 ? exportItems : registrations;
    if (!items || items.length === 0) {
      alert('No registrations to export');
      return;
    }
    const headers = ['ID', 'Full Name', 'Email', 'Phone', 'Portal Status', 'Account Type', 'Created At'];
    const rows = items.map((r) => [
      `"${r.id || ''}"`,
      `"${r.fullName || ''}"`,
      `"${r.email || ''}"`,
      `"${r.phone || ''}"`,
      `"${r.portalStatus || ''}"`,
      `"${r.accountType || ''}"`,
      `"${r.createdAt || ''}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ananya_portal_registrations_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status?: string) => {
    switch (status?.toLowerCase()) {
      case 'verified':
        return 'badge-verified';
      case 'pending review':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'active':
        return 'badge-primary';
      default:
        return 'bg-bg-subtle text-text-mid border-border-subtle';
    }
  };

  // Define table columns
  const columns: Column<Registration>[] = [
    {
      key: 'fullName',
      header: 'Client',
      cell: (reg) => (
        <div className="flex items-center gap-3 min-w-[180px]">
          <div className="w-9 h-9 rounded-sm bg-brand-primary text-white flex items-center justify-center font-medium text-sm shrink-0 shadow-xs">
            {reg.firstName?.[0]?.toUpperCase() || reg.fullName?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-text-dark truncate max-w-[170px]">
              {reg.fullName}
            </div>
            <div className="text-xs text-text-mid mt-0.5 whitespace-nowrap">
              {new Date(reg.createdAt).toLocaleDateString(undefined, {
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
      cell: (reg) => (
        <div className="flex flex-col gap-1 max-w-[230px]">
          <a
            href={`mailto:${reg.email}`}
            className="text-xs font-medium text-text-dark hover:text-brand-primary flex items-center gap-1.5 hover:underline truncate"
            title={reg.email}
          >
            <Mail className="w-3.5 h-3.5 text-brand-primary shrink-0" />
            <span className="truncate">{reg.email}</span>
          </a>
          <a
            href={`tel:${reg.phone}`}
            className="text-xs text-text-mid hover:text-brand-primary flex items-center gap-1.5 whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5 text-text-mid shrink-0" />
            <span>{reg.phone}</span>
          </a>
        </div>
      ),
    },
    {
      key: 'accountType',
      header: 'Account Type',
      cell: (reg) => (
        <span className="px-2.5 py-0.5 rounded-sm bg-bg-light text-text-dark text-xs font-medium border border-border-subtle whitespace-nowrap">
          {reg.accountType || 'Client Portal'}
        </span>
      ),
    },
    {
      key: 'portalStatus',
      header: 'Portal Status',
      cell: (reg) => (
        <select
          value={reg.portalStatus || 'Pending Review'}
          onChange={(e) => handleUpdateStatus(reg.id, e.target.value as PortalStatus)}
          className={`px-2.5 py-1 rounded-sm text-xs font-medium border cursor-pointer focus:outline-none transition-all ${getStatusBadge(
            reg.portalStatus
          )}`}
        >
          <option value="Verified">Verified</option>
          <option value="Active">Active</option>
          <option value="Pending Review">Pending Review</option>
          <option value="Suspended">Suspended</option>
        </select>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (reg) => (
        <div className="flex items-center justify-end">
          <button
            onClick={() => {
              if (confirm(`Delete registration for ${reg.fullName}?`)) {
                handleDeleteRegistration(reg.id);
              }
            }}
            type="button"
            className="p-1.5 rounded-sm bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white transition-all cursor-pointer"
            title="Delete account"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const totalCount = registrations.length;
  const verifiedCount = registrations.filter(
    (r) => (r.portalStatus || '').toLowerCase() === 'verified'
  ).length;
  const activeCount = registrations.filter(
    (r) => (r.portalStatus || '').toLowerCase() === 'active'
  ).length;
  const pendingCount = registrations.filter(
    (r) => !r.portalStatus || r.portalStatus.toLowerCase() === 'pending review'
  ).length;

  const stats = [
    {
      label: 'Total Accounts',
      value: totalCount,
      icon: Users,
      iconBg: 'bg-brand-primary/10 text-brand-primary',
    },
    {
      label: 'Verified',
      value: verifiedCount,
      icon: ShieldCheck,
      iconBg: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Active',
      value: activeCount,
      icon: UserCheck,
      iconBg: 'bg-brand-accent/10 text-brand-accent',
    },
    {
      label: 'Pending Review',
      value: pendingCount,
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <AdminLayout
      title="Client Portal Registrations"
      onRefresh={fetchRegistrations}
      isRefreshing={isRefreshing}
    >
      <div className="space-y-5">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-medium text-text-dark font-heading">
              Registered Client Accounts
            </h2>
            <p className="text-xs text-text-light mt-0.5">
              Clients who registered through the portal modal on the website.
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
              <UserPlus className="w-3.5 h-3.5" /> Register Client
            </button>
          </div>
        </div>

        {/* Stats Cards */}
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

        {/* External Search & Status Filter Bar */}
        <div className="bg-white rounded-sm border border-border-subtle shadow-xs p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-light absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search registered clients by name, email, or phone..."
              className="w-full pl-9 pr-4 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs text-text-dark focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all"
            />
          </div>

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
                    ? registrations.length
                    : registrations.filter(
                        (r) => (r.portalStatus || 'Pending Review').toLowerCase() === st.toLowerCase()
                      ).length;
                return (
                  <option key={st} value={st}>
                    {st} ({count})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* DataTable (Table & Pagination Only) */}
        <DataTable
          data={filteredRegistrations}
          columns={columns}
          getRowId={(reg) => reg.id}
          searchable={false}
          enablePagination={true}
          defaultPageSize={10}
          emptyMessage="No registered clients found"
          emptySubtext="Try adjusting your search query or status filter."
          footerLabel="Ananya Tax Co • Portal Registrations"
        />
      </div>

      {showNewModal && (
        <NewRegistrationModal
          onClose={() => setShowNewModal(false)}
          onAdd={handleAddRegistration}
        />
      )}
    </AdminLayout>
  );
}
