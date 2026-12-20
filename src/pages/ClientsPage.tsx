import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import NewClientModal from '@/components/NewClientModal';
import { Client, ClientStatus, ClientType } from '@/types';
import { ClientsService } from '@/services/clients.service';
import { Download, Trash2, UserPlus, Users, Building, CheckCircle2, Clock, Eye, Briefcase, Search, Mail, Phone } from 'lucide-react';

const STATUS_FILTERS: string[] = ['All', 'Active', 'Onboarding', 'Filing Pending', 'Completed', 'Inactive'];
const TYPE_FILTERS: string[] = ['All', 'Individual', 'Corporate', 'Small Business', 'Partnership'];

export default function ClientsPage() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [clientTypeFilter, setClientTypeFilter] = useState<string>('All');

  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      if (
        statusFilter !== 'All' &&
        (client.status || 'Active').toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        clientTypeFilter !== 'All' &&
        (client.clientType || '').toLowerCase() !== clientTypeFilter.toLowerCase()
      ) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matches =
          client.clientName?.toLowerCase().includes(q) ||
          client.companyName?.toLowerCase().includes(q) ||
          client.email?.toLowerCase().includes(q) ||
          client.phone?.toLowerCase().includes(q) ||
          client.assignedCPA?.toLowerCase().includes(q) ||
          client.id?.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [clients, statusFilter, clientTypeFilter, searchQuery]);

  const fetchClients = async () => {
    try {
      setIsRefreshing(true);
      const result = await ClientsService.getClients();
      setClients(result.data);
    } catch (err) {
      console.error('Error fetching clients:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  // Update status handler
  const handleUpdateStatus = async (id: string, status: ClientStatus) => {
    try {
      await ClientsService.updateClientStatus(id, status);
      setClients((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
    } catch (err) {
      console.error('Error updating client status:', err);
    }
  };

  // Delete client handler
  const handleDeleteClient = async (id: string) => {
    try {
      await ClientsService.deleteClient(id);
      setClients((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error('Error deleting client:', err);
    }
  };

  // Add client handler
  const handleAddClient = async (newClient: Partial<Client>) => {
    try {
      const created = await ClientsService.createClient(newClient);
      setClients((prev) => [created, ...prev]);
    } catch (err) {
      console.error('Error adding client:', err);
    }
  };

  // CSV Export handler
  const handleExportCSV = (exportItems?: Client[]) => {
    const items = exportItems && exportItems.length > 0 ? exportItems : clients;
    if (!items || items.length === 0) {
      alert('No client records to export');
      return;
    }
    const headers = [
      'Client ID',
      'Client Name',
      'Company Name',
      'Email',
      'Phone',
      'Client Type',
      'Assigned CPA',
      'Tax Year',
      'Filing Status',
      'Total Filings',
      'Last Filing Date',
      'Notes',
      'Created At',
    ];
    const rows = items.map((c) => [
      `"${c.id || ''}"`,
      `"${c.clientName || ''}"`,
      `"${c.companyName || ''}"`,
      `"${c.email || ''}"`,
      `"${c.phone || ''}"`,
      `"${c.clientType || ''}"`,
      `"${c.assignedCPA || ''}"`,
      `"${c.taxYear || ''}"`,
      `"${c.status || ''}"`,
      `"${c.totalFilings || 0}"`,
      `"${c.lastFilingDate || ''}"`,
      `"${(c.notes || '').replace(/"/g, '""')}"`,
      `"${c.createdAt || ''}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ananya_clients_directory_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Status Badge Styling Helper
  const getStatusBadgeClass = (status?: string) => {
    switch (status) {
      case 'Active':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100';
      case 'Onboarding':
        return 'bg-blue-50 text-blue-800 border-blue-300 hover:bg-blue-100';
      case 'Filing Pending':
        return 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100';
      case 'Completed':
        return 'bg-purple-50 text-purple-800 border-purple-300 hover:bg-purple-100';
      case 'Inactive':
        return 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  // Client Type Badge Styling Helper
  const getTypeBadgeClass = (type?: string) => {
    switch (type) {
      case 'Corporate':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Individual':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'Partnership':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Small Business':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  // Computed summary metrics
  const metrics = useMemo(() => {
    const total = clients.length;
    const active = clients.filter((c) => c.status === 'Active').length;
    const corporate = clients.filter((c) => c.clientType === 'Corporate' || c.clientType === 'Small Business').length;
    const pendingFiling = clients.filter((c) => c.status === 'Filing Pending' || c.status === 'Onboarding').length;
    return { total, active, corporate, pendingFiling };
  }, [clients]);

  // Table Columns Definition
  const columns: Column<Client>[] = [
    {
      key: 'clientName',
      header: 'Client & Entity',
      cell: (client) => (
        <div className="flex items-center gap-3 min-w-[185px]">
          <div className="w-9 h-9 rounded-sm bg-brand-primary text-white flex items-center justify-center font-medium text-sm shrink-0 shadow-xs">
            {client.clientName?.[0]?.toUpperCase() || 'C'}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-text-dark truncate max-w-[175px]">
              {client.clientName}
            </div>
            <p className="text-xs text-text-mid truncate max-w-[175px] mt-0.5">
              {client.companyName || 'Individual Tax Return'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'clientType',
      header: 'Entity Type',
      cell: (client) => (
        <span className={`px-2.5 py-0.5 rounded-sm text-xs font-medium border whitespace-nowrap ${getTypeBadgeClass(client.clientType)}`}>
          {client.clientType}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Contact',
      cell: (client) => (
        <div className="flex flex-col gap-1 max-w-[220px]" onClick={(e) => e.stopPropagation()}>
          <a
            href={`mailto:${client.email}`}
            className="text-xs font-medium text-text-dark hover:text-brand-primary flex items-center gap-1.5 hover:underline truncate"
            title={client.email}
          >
            <Mail className="w-3.5 h-3.5 text-brand-primary shrink-0" />
            <span className="truncate">{client.email}</span>
          </a>
          {client.phone && (
            <a
              href={`tel:${client.phone}`}
              className="text-xs text-text-mid hover:text-brand-primary flex items-center gap-1.5 whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-text-mid shrink-0" />
              <span>{client.phone}</span>
            </a>
          )}
        </div>
      ),
    },
    {
      key: 'assignedCPA',
      header: 'Lead CPA',
      cell: (client) => (
        <div className="flex items-center gap-1.5 text-xs text-text-dark whitespace-nowrap">
          <Briefcase className="w-3.5 h-3.5 text-brand-primary shrink-0" />
          <span className="font-medium">{client.assignedCPA || 'Unassigned'}</span>
        </div>
      ),
    },
    {
      key: 'taxYear',
      header: 'Tax Year',
      cell: (client) => (
        <div className="whitespace-nowrap">
          <span className="inline-block px-2 py-0.5 rounded-sm bg-bg-light text-text-dark font-medium text-xs border border-border-subtle">
            {client.taxYear}
          </span>
          <span className="block text-[11px] text-text-mid mt-0.5">
            {client.totalFilings} return{client.totalFilings === 1 ? '' : 's'}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Filing Status',
      cell: (client) => (
        <div onClick={(e) => e.stopPropagation()}>
          <select
            value={client.status || 'Active'}
            onChange={(e) => handleUpdateStatus(client.id, e.target.value as ClientStatus)}
            className={`px-2.5 py-1 rounded-sm text-xs font-medium border cursor-pointer focus:outline-none transition-all ${getStatusBadgeClass(
              client.status
            )}`}
          >
            <option value="Active">Active</option>
            <option value="Onboarding">Onboarding</option>
            <option value="Filing Pending">Filing Pending</option>
            <option value="Completed">Completed</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (client) => (
        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => navigate(`/clients/${client.id}`)}
            type="button"
            className="p-1.5 rounded-sm bg-brand-primary/10 text-brand-primary border border-brand-primary/20 hover:bg-brand-primary hover:text-white transition-all cursor-pointer"
            title="View Client Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              if (confirm(`Are you sure you want to delete client record for ${client.clientName}?`)) {
                handleDeleteClient(client.id);
              }
            }}
            type="button"
            className="p-1.5 rounded-sm bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white transition-all cursor-pointer"
            title="Delete Client"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const stats = [
    {
      label: 'Total Clients',
      value: metrics.total,
      icon: Users,
      iconBg: 'bg-brand-primary/10 text-brand-primary',
    },
    {
      label: 'Active Clients',
      value: metrics.active,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Business / Corporate',
      value: metrics.corporate,
      icon: Building,
      iconBg: 'bg-brand-accent/10 text-brand-accent',
    },
    {
      label: 'Filings Pending',
      value: metrics.pendingFiling,
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <AdminLayout
      title="Tax Clients Directory"
      onRefresh={fetchClients}
      isRefreshing={isRefreshing}
    >
      <div className="space-y-5">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-medium text-text-dark font-heading">
              Client Accounts Directory
            </h2>
            <p className="text-xs text-text-light mt-0.5">
              Comprehensive management of individual and corporate tax clients, assigned CPAs, and filing statuses.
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
              <UserPlus className="w-3.5 h-3.5" /> Add New Client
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

        {/* External Search & Filters Bar */}
        <div className="bg-white rounded-sm border border-border-subtle shadow-xs p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-light absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clients by name, company, email, phone, CPA..."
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
                      ? clients.length
                      : clients.filter(
                          (c) => (c.status || 'Active').toLowerCase() === st.toLowerCase()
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
              value={clientTypeFilter}
              onChange={(e) => setClientTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:bg-white focus:border-brand-primary cursor-pointer"
            >
              {TYPE_FILTERS.map((type) => (
                <option key={type} value={type}>
                  {type === 'All' ? 'All Entity Types' : type}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* DataTable (Table & Pagination Only) */}
        <DataTable
          data={filteredClients}
          columns={columns}
          getRowId={(client) => client.id}
          searchable={false}
          onRowClick={(client) => navigate(`/clients/${client.id}`)}
          enablePagination={true}
          defaultPageSize={10}
          emptyMessage="No clients found"
          emptySubtext="Try adjusting your search terms or entity type filter."
          footerLabel="Ananya Tax Co • Client Directory"
        />

        {/* New Client Modal */}
        {showNewModal && (
          <NewClientModal
            onClose={() => setShowNewModal(false)}
            onAdd={handleAddClient}
          />
        )}
      </div>
    </AdminLayout>
  );
}
