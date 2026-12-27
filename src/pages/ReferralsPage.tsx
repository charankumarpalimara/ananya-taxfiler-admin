import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import { ReferralAdminService, AdminReferralItem } from '@/services/referral.service';
import { Gift, Search, CheckCircle2, Clock, DollarSign, Users } from 'lucide-react';

export default function ReferralsPage() {
  const [referrals, setReferrals] = useState<AdminReferralItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [rewardFilter, setRewardFilter] = useState('All');

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await ReferralAdminService.getAll();
      setReferrals(data);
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
    return referrals.filter((item) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.referredName.toLowerCase().includes(q) ||
        item.referredEmail.toLowerCase().includes(q) ||
        (item.referrer?.fullName || '').toLowerCase().includes(q) ||
        (item.referrer?.email || '').toLowerCase().includes(q);
      const matchesReward = rewardFilter === 'All' || item.rewardStatus === rewardFilter;
      return matchesSearch && matchesReward;
    });
  }, [referrals, search, rewardFilter]);

  const stats = useMemo(
    () => ({
      total: referrals.length,
      completed: referrals.filter((r) => r.referralStatus === 'completed').length,
      pending: referrals.filter((r) => r.referralStatus === 'pending').length,
      paidAmount: referrals
        .filter((r) => r.rewardStatus === 'paid')
        .reduce((sum, r) => sum + Number(r.rewardAmount || 0), 0),
    }),
    [referrals]
  );

  const handleToggleReward = async (item: AdminReferralItem) => {
    const nextReward = item.rewardStatus === 'paid' ? 'pending' : 'paid';
    const nextReferral = nextReward === 'paid' ? 'completed' : item.referralStatus;
    try {
      await ReferralAdminService.updateStatus(item.id, {
        rewardStatus: nextReward,
        referralStatus: nextReferral,
      });
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const columns: Column<AdminReferralItem>[] = [
    {
      key: 'referrer',
      header: 'Referrer',
      cell: (row) => (
        <div className="min-w-[160px]">
          <p className="font-medium text-text-dark">{row.referrer?.fullName || 'Portal Client'}</p>
          <p className="text-[11px] text-text-light">{row.referrer?.email || '—'}</p>
        </div>
      ),
    },
    {
      key: 'referredName',
      header: 'Referred Friend',
      cell: (row) => (
        <div className="min-w-[160px]">
          <p className="font-medium text-text-dark">{row.referredName}</p>
          <p className="text-[11px] text-text-light">{row.referredEmail}</p>
        </div>
      ),
    },
    {
      key: 'rewardAmount',
      header: 'Reward',
      cell: (row) => (
        <span className="font-medium text-text-dark tabular-nums">
          ${Number(row.rewardAmount || 50).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'rewardStatus',
      header: 'Payout Status',
      cell: (row) =>
        row.rewardStatus === 'paid' ? (
          <span className="px-2.5 py-0.5 rounded-sm text-[11px] font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">
            Paid
          </span>
        ) : (
          <span className="px-2.5 py-0.5 rounded-sm text-[11px] font-medium border bg-amber-50 text-amber-700 border-amber-200">
            Pending
          </span>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <button
          type="button"
          onClick={() => handleToggleReward(row)}
          className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
            row.rewardStatus === 'paid'
              ? 'bg-bg-light hover:bg-bg-subtle text-text-dark border border-border-subtle'
              : 'bg-brand-primary hover:bg-brand-secondary text-white'
          }`}
        >
          {row.rewardStatus === 'paid' ? 'Mark Pending' : 'Mark Paid'}
        </button>
      ),
    },
  ];

  return (
    <AdminLayout onRefresh={fetchData} isRefreshing={loading}>
      <div>
        <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
          Referral Program
        </h2>
        <p className="text-xs sm:text-sm text-text-light mt-0.5">
          Track client referrals and approve referral reward payouts.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">Total Referrals</p>
            <p className="text-2xl font-medium text-text-dark mt-1 tabular-nums">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-brand-primary/10 text-brand-primary flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">Completed</p>
            <p className="text-2xl font-medium text-emerald-600 mt-1 tabular-nums">{stats.completed}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">Pending</p>
            <p className="text-2xl font-medium text-amber-600 mt-1 tabular-nums">{stats.pending}</p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-text-light">Rewards Paid</p>
            <p className="text-2xl font-medium text-brand-accent mt-1 tabular-nums">
              ${stats.paidAmount.toLocaleString()}
            </p>
          </div>
          <div className="w-10 h-10 rounded-sm bg-brand-accent/10 text-brand-accent flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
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
            placeholder="Search by referrer or referred friend..."
            className="w-full pl-10 pr-4 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
          />
        </div>
        <select
          value={rewardFilter}
          onChange={(e) => setRewardFilter(e.target.value)}
          className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:border-brand-primary cursor-pointer"
        >
          <option value="All">All Payouts</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
        </select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(r) => r.id}
        searchable={false}
        emptyMessage="No referral records found"
        emptySubtext="Client referrals submitted through the website or client portal will appear here."
        footerLabel="Ananya Tax Co • Referrals"
      />
    </AdminLayout>
  );
}
