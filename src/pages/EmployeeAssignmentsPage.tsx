import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import { StatCard, StatsGrid } from '@/components/StatCard';
import SearchableSelect from '@/components/SearchableSelect';
import {
  CallAssignService,
  EmployeeSummaryRecord,
} from '@/services/callAssign.service';
import { RbacService, StaffMember } from '@/services/rbac.service';
import {
  Users,
  ListChecks,
  PhoneMissed,
  ShieldCheck,
  Repeat,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

export default function EmployeeAssignmentsPage() {
  const [rows, setRows] = useState<EmployeeSummaryRecord[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [staffSearchLoading, setStaffSearchLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [totals, setTotals] = useState({
    employees: 0,
    assigned: 0,
    uncalled: 0,
    followedUp: 0,
  });
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Clean Reassign Uncalled modal state
  const [sourceEmp, setSourceEmp] = useState<EmployeeSummaryRecord | null>(null);
  const [targetEmpId, setTargetEmpId] = useState('');
  const [moveCount, setMoveCount] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchSummary = async (nextPage = page, nextLimit = pageSize, nextSearch = search) => {
    setLoading(true);
    try {
      const [summaryRes, staffRes] = await Promise.all([
        CallAssignService.getEmployeeSummaryPaginated({
          search: nextSearch.trim() || undefined,
          page: nextPage,
          limit: nextLimit,
        }),
        staff.length > 0
          ? Promise.resolve(staff)
          : RbacService.getStaffPaginated({ isActive: 'true', page: 1, limit: 200 }).then((r) => r.data),
      ]);
      setRows(summaryRes.data);
      setTotals(summaryRes.totals);
      setPagination({
        total: summaryRes.pagination.total,
        totalPages: summaryRes.pagination.totalPages,
      });
      if (staff.length === 0) setStaff(staffRes);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Failed to load employee data summary.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSummary(page, pageSize, search);
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [page, pageSize, search]);

  const handleStaffSearch = useCallback((q: string) => {
    setStaffSearchLoading(true);
    RbacService.getStaffPaginated({
      isActive: 'true',
      search: q.trim() || undefined,
      page: 1,
      limit: 20,
    })
      .then((res) => setStaff(res.data))
      .catch(() => {})
      .finally(() => setStaffSearchLoading(false));
  }, []);

  const openReassign = (row: EmployeeSummaryRecord) => {
    setSourceEmp(row);
    setTargetEmpId('');
    setMoveCount('');
    setFeedback(null);
  };

  const handleConfirmReassign = async () => {
    if (!sourceEmp || !targetEmpId) return;
    setSaving(true);
    try {
      const res = await CallAssignService.reassignLeads({
        fromEmpId: sourceEmp.empId,
        toEmpId: targetEmpId,
        count: moveCount ? parseInt(moveCount, 10) : undefined,
      });
      setFeedback({
        type: 'ok',
        text: `Moved ${res.reassignedCount} uncalled lead(s) from ${sourceEmp.empName} to ${res.toEmpName}. All ${sourceEmp.followedUpCount} followed-up lead(s) remained safely with ${sourceEmp.empName}.`,
      });
      setSourceEmp(null);
      await fetchSummary();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Failed to reassign leads.' });
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<EmployeeSummaryRecord>[] = [
    {
      key: 'empName',
      header: 'Employee',
      cell: (row) => (
        <div className="flex items-center gap-3 min-w-[200px] py-0.5">
          <div className="w-9 h-9 rounded-sm bg-brand-accent text-white flex items-center justify-center font-semibold text-sm shrink-0">
            {row.empName?.[0]?.toUpperCase() || 'E'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-text-dark truncate">{row.empName}</p>
            {row.email && (
              <p className="text-xs text-text-light truncate">{row.email}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'totalAssigned',
      header: 'Total Assigned',
      align: 'center',
      cell: (row) => (
        <span className="text-sm font-semibold text-text-dark tabular-nums">
          {row.totalAssigned.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'uncalledCount',
      header: 'Uncalled (Can Move)',
      align: 'center',
      cell: (row) => (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tabular-nums border ${row.uncalledCount > 0
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
        >
          {row.uncalledCount.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'followedUpCount',
      header: 'Followed Up (Protected)',
      align: 'center',
      cell: (row) => (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tabular-nums bg-emerald-50 text-emerald-700 border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5" />
          {row.followedUpCount.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'interestedCount',
      header: 'Interested / Converted',
      align: 'center',
      cell: (row) => (
        <span className="text-sm font-semibold text-brand-primary tabular-nums">
          {row.interestedCount.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'lastAssignedAt',
      header: 'Last Assigned',
      cell: (row) => (
        <span className="text-xs text-text-mid whitespace-nowrap">
          {row.lastAssignedAt
            ? new Date(row.lastAssignedAt).toLocaleDateString()
            : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      cell: (row) => (
        <button
          type="button"
          disabled={row.uncalledCount === 0}
          onClick={() => openReassign(row)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          title={
            row.uncalledCount === 0
              ? 'No uncalled leads to reassign'
              : 'Reassign only uncalled leads to another employee'
          }
        >
          <Repeat className="w-3.5 h-3.5" />
          Reassign Uncalled
        </button>
      ),
    },
  ];

  return (
    <AdminLayout onRefresh={fetchSummary} isRefreshing={loading}>
      <div>
        <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
          Employee Assigned Data
        </h2>
        <p className="text-xs sm:text-sm text-text-light mt-0.5">
          View assigned leads per employee. Only <strong>uncalled</strong> leads can be reassigned — followed-up data stays protected.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-sm border text-xs flex items-center gap-2.5 ${feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <StatsGrid>
        <StatCard
          label="Employees"
          value={totals.employees}
          icon={Users}
          tone="navy"
          subtext="Active & historical"
        />
        <StatCard
          label="Total Assigned"
          value={totals.assigned}
          icon={ListChecks}
          tone="primary"
          subtext="Across all employees"
        />
        <StatCard
          label="Uncalled Leads"
          value={totals.uncalled}
          icon={PhoneMissed}
          tone="amber"
          subtext="Eligible to reassign"
        />
        <StatCard
          label="Followed Up (Safe)"
          value={totals.followedUp}
          icon={ShieldCheck}
          tone="emerald"
          subtext="Protected from reassignment"
        />
      </StatsGrid>

      <DataTable
        data={rows}
        columns={columns}
        getRowId={(r) => r.empId}
        searchable
        loading={loading}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search employee name or email..."
        emptyMessage={loading ? 'Loading employee summary...' : 'No employees found'}
        emptySubtext="Assign leads from Give Data / Assign to see employee totals here."
        footerLabel="Ananya Tax Co • Employee Assigned Data"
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

      {/* Reassign Uncalled Modal */}
      {sourceEmp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-md overflow-visible">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-brand-primary" />
                <h3 className="text-sm font-semibold text-text-dark">
                  Reassign Uncalled Leads
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSourceEmp(null)}
                className="p-1 text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-sm bg-bg-light border border-border-subtle space-y-1.5">
                <p className="text-sm font-semibold text-text-dark">
                  From: {sourceEmp.empName}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-amber-700 font-semibold">
                    {sourceEmp.uncalledCount} uncalled (can move)
                  </span>
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {sourceEmp.followedUpCount} followed up (stays safe)
                  </span>
                </div>
              </div>

              <div>
                <label className="font-medium text-text-dark block mb-1">
                  Move To Employee
                </label>
                <SearchableSelect
                  value={targetEmpId}
                  onChange={setTargetEmpId}
                  onSearchChange={handleStaffSearch}
                  loading={staffSearchLoading}
                  placeholder="Select new employee..."
                  searchPlaceholder="Search employee name or email..."
                  emptyMessage="No matching employees found"
                  options={staff
                    .filter((s) => s.id !== sourceEmp.empId)
                    .map((s) => ({
                      value: s.id,
                      label: s.name,
                      sublabel: s.email,
                    }))}
                />
              </div>

              <div>
                <label className="font-medium text-text-dark block mb-1">
                  Count to Move (blank = all {sourceEmp.uncalledCount} uncalled)
                </label>
                <input
                  type="number"
                  min={1}
                  max={sourceEmp.uncalledCount}
                  value={moveCount}
                  onChange={(e) => setMoveCount(e.target.value)}
                  placeholder={`All ${sourceEmp.uncalledCount} uncalled`}
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setSourceEmp(null)}
                  className="px-3.5 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving || !targetEmpId}
                  onClick={handleConfirmReassign}
                  className="px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white font-medium cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Moving...' : 'Confirm Reassign'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
