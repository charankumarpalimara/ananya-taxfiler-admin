import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminLayout from '@/layouts/AdminLayout';
import { StatCard, StatsGrid } from '@/components/StatCard';
import {
  CallAssignService,
  CallSheetRecord,
  CallStatsSummary,
} from '@/services/callAssign.service';
import { RbacService, StaffMember } from '@/services/rbac.service';
import {
  Split,
  Users,
  RotateCcw,
  Repeat,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  ArrowRight,
  ListChecks,
  PhoneCall,
} from 'lucide-react';

export default function GiveDataPage() {
  const [searchParams] = useSearchParams();
  const initialSheetId = searchParams.get('sheetId') || 'ALL';

  const [sheets, setSheets] = useState<CallSheetRecord[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [stats, setStats] = useState<CallStatsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedSheetId, setSelectedSheetId] = useState<string>(initialSheetId);
  const [mode, setMode] = useState<'equal' | 'custom'>('equal');
  const [equalTotal, setEqualTotal] = useState<number>(20);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customCounts, setCustomCounts] = useState<Record<string, number>>({});
  const [assigning, setAssigning] = useState(false);

  const [retrieveEmpId, setRetrieveEmpId] = useState<string>('ALL');
  const [retrieveCount, setRetrieveCount] = useState<string>('');
  const [retrieving, setRetrieving] = useState(false);

  const [reassignFromId, setReassignFromId] = useState<string>('');
  const [reassignToId, setReassignToId] = useState<string>('');
  const [reassignCount, setReassignCount] = useState<string>('');
  const [reassigning, setReassigning] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sheetsData, staffData, statsData] = await Promise.all([
        CallAssignService.getSheets(),
        RbacService.getStaff(),
        CallAssignService.getStats(),
      ]);
      setSheets(sheetsData);
      const activeStaff = staffData.filter((s) => s.isActive !== false);
      setStaff(activeStaff);
      setStats(statsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const availablePool = useMemo(() => {
    if (selectedSheetId === 'ALL') {
      return sheets.reduce((sum, s) => sum + (s.remainingPool || 0), 0);
    }
    const s = sheets.find((x) => x.id === selectedSheetId);
    return s?.remainingPool || 0;
  }, [sheets, selectedSheetId]);

  const toggleStaff = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllStaff = () => {
    if (selectedIds.length === staff.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(staff.map((s) => s.id));
    }
  };

  const computedAllocations = useMemo(() => {
    if (selectedIds.length === 0) return [];
    if (mode === 'custom') {
      return selectedIds.map((id) => ({
        empId: id,
        count: Math.max(0, Number(customCounts[id] || 0)),
      }));
    }
    const cap = Math.min(Math.max(0, Number(equalTotal || 0)), availablePool);
    const base = Math.floor(cap / selectedIds.length);
    const rem = cap % selectedIds.length;
    return selectedIds.map((id, idx) => ({
      empId: id,
      count: base + (idx < rem ? 1 : 0),
    }));
  }, [mode, selectedIds, customCounts, equalTotal, availablePool]);

  const totalToAssign = useMemo(
    () => computedAllocations.reduce((sum, a) => sum + a.count, 0),
    [computedAllocations]
  );

  const handleAssign = async () => {
    setFeedback(null);
    if (totalToAssign <= 0) {
      setFeedback({ type: 'err', text: 'Select staff members and specify at least 1 lead to assign.' });
      return;
    }
    if (totalToAssign > availablePool) {
      setFeedback({ type: 'err', text: `Cannot assign ${totalToAssign} leads. Only ${availablePool} left in pool.` });
      return;
    }
    setAssigning(true);
    try {
      const res = await CallAssignService.splitLeads({
        sheetId: selectedSheetId,
        allocations: computedAllocations,
      });
      setFeedback({
        type: 'ok',
        text: `Assigned ${res.totalAssigned} leads across ${res.summary.length} staff member(s). ${res.remainingPool} left in pool.`,
      });
      await fetchData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Failed to assign leads.' });
    } finally {
      setAssigning(false);
    }
  };

  const handleRetrieve = async () => {
    setFeedback(null);
    setRetrieving(true);
    try {
      const res = await CallAssignService.retrieveLeads({
        empId: retrieveEmpId,
        sheetId: selectedSheetId,
        count: retrieveCount ? Number(retrieveCount) : undefined,
      });
      setFeedback({
        type: 'ok',
        text: `Retrieved ${res.retrievedCount} uncalled lead(s) back to the unassigned pool.`,
      });
      setRetrieveCount('');
      await fetchData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'No uncalled leads available to retrieve.' });
    } finally {
      setRetrieving(false);
    }
  };

  const handleReassign = async () => {
    if (!reassignFromId || !reassignToId) {
      setFeedback({ type: 'err', text: 'Select both the current employee and the new employee.' });
      return;
    }
    if (reassignFromId === reassignToId) {
      setFeedback({ type: 'err', text: 'Please choose a different employee to reassign to.' });
      return;
    }
    setFeedback(null);
    setReassigning(true);
    try {
      const res = await CallAssignService.reassignLeads({
        fromEmpId: reassignFromId,
        toEmpId: reassignToId,
        sheetId: selectedSheetId,
        count: reassignCount ? parseInt(reassignCount, 10) : undefined,
      });
      setFeedback({
        type: 'ok',
        text: `Moved ${res.reassignedCount} uncalled lead(s) to ${res.toEmpName}. Followed-up leads stayed safely with the original employee.`,
      });
      setReassignCount('');
      await fetchData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'No uncalled leads available to reassign.' });
    } finally {
      setReassigning(false);
    }
  };

  return (
    <AdminLayout onRefresh={fetchData} isRefreshing={loading}>
      <div>
        <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
          Give Data Today &amp; Assign Calls
        </h2>
        <p className="text-xs sm:text-sm text-text-light mt-0.5">
          Split unassigned calling leads across active staff members or retrieve uncalled leads back to the pool.
        </p>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-sm border text-xs flex items-center gap-2.5 ${
            feedback.type === 'ok'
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

      {/* Pool Stats */}
      <StatsGrid>
        <StatCard
          label="Selected Pool Available"
          value={availablePool}
          icon={FileSpreadsheet}
          tone="primary"
        />
        <StatCard
          label="Total Assigned"
          value={stats?.assignedLeads ?? 0}
          icon={ListChecks}
          tone="navy"
        />
        <StatCard
          label="Active Staff"
          value={staff.length}
          icon={Users}
          tone="slate"
        />
        <StatCard
          label="Calls Completed"
          value={stats?.calledLeads ?? 0}
          icon={PhoneCall}
          tone="emerald"
        />
      </StatsGrid>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Split Configuration */}
        <div className="lg:col-span-2 bg-white rounded-sm border border-border-subtle shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-brand-primary/10 text-brand-primary flex items-center justify-center">
                <Split className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-text-dark leading-tight">
                  Assign Leads to Staff
                </h3>
                <p className="text-[11px] text-text-light">
                  Distribute unassigned leads in 3 quick steps
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-sm border border-border-subtle bg-bg-light p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('equal')}
                className={`px-3 py-1.5 rounded-sm font-medium transition-colors cursor-pointer ${
                  mode === 'equal'
                    ? 'bg-brand-primary text-white shadow-2xs'
                    : 'text-text-mid hover:text-text-dark'
                }`}
              >
                Equal Split
              </button>
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`px-3 py-1.5 rounded-sm font-medium transition-colors cursor-pointer ${
                  mode === 'custom'
                    ? 'bg-brand-primary text-white shadow-2xs'
                    : 'text-text-mid hover:text-text-dark'
                }`}
              >
                Custom Counts
              </button>
            </div>
          </div>

          <div className="p-5 space-y-6 text-xs">
            {/* Step 1: Choose Source Sheet & Quantity */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-brand-accent text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-text-dark">
                  Choose Lead Pool
                </span>
              </div>

              <div className={`grid grid-cols-1 ${mode === 'equal' ? 'sm:grid-cols-2' : ''} gap-4`}>
                <div>
                  <label className="font-medium text-text-mid flex items-center gap-1.5 mb-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-brand-primary" />
                    Source Sheet
                  </label>
                  <select
                    value={selectedSheetId}
                    onChange={(e) => setSelectedSheetId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-sm bg-bg-light border border-border-subtle text-sm text-text-dark font-medium focus:outline-none focus:bg-white focus:border-brand-primary cursor-pointer"
                  >
                    <option value="ALL">
                      All Sheets Combined ({sheets.reduce((s, x) => s + x.remainingPool, 0)} left)
                    </option>
                    {sheets.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.remainingPool} left)
                      </option>
                    ))}
                  </select>
                </div>

                {mode === 'equal' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-medium text-text-mid">
                        Leads to Distribute
                      </label>
                      <span className="text-[11px] text-text-light tabular-nums">
                        {availablePool} available
                      </span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={availablePool || 1}
                      value={equalTotal}
                      onChange={(e) => setEqualTotal(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-sm bg-bg-light border border-border-subtle text-sm text-text-dark font-semibold focus:bg-white focus:outline-none focus:border-brand-primary tabular-nums"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-border-subtle" />

            {/* Step 2: Select Employees */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-brand-accent text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-dark">
                    Select Employees
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-bg-subtle text-text-mid text-[11px] font-medium tabular-nums">
                    {selectedIds.length} / {staff.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={selectAllStaff}
                  className="text-brand-primary hover:text-brand-secondary font-medium cursor-pointer"
                >
                  {selectedIds.length === staff.length ? 'Clear All' : 'Select All'}
                </button>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {staff.length === 0 ? (
                  <p className="py-8 text-center text-text-light border border-dashed border-border-subtle rounded-sm">
                    No active employees found. Add staff in Administration → Staff Management.
                  </p>
                ) : (
                  staff.map((member) => {
                    const checked = selectedIds.includes(member.id);
                    const alloc = computedAllocations.find((a) => a.empId === member.id);
                    return (
                      <div
                        key={member.id}
                        onClick={() => toggleStaff(member.id)}
                        className={`px-3.5 py-3 rounded-sm border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                          checked
                            ? 'bg-brand-primary/5 border-brand-primary shadow-2xs'
                            : 'bg-white border-border-subtle hover:border-brand-primary/40 hover:bg-bg-light'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {}}
                            className="accent-brand-primary w-4 h-4 cursor-pointer shrink-0"
                          />
                          <div className="w-9 h-9 rounded-sm bg-brand-accent text-white flex items-center justify-center font-semibold text-sm shrink-0">
                            {member.name?.[0]?.toUpperCase() || 'S'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-text-dark truncate">
                              {member.name}
                            </p>
                            <p className="text-xs text-text-light truncate">
                              {member.roleInfo?.name || member.role} • {member.email}
                            </p>
                          </div>
                        </div>

                        {checked && mode === 'custom' ? (
                          <div
                            className="flex items-center gap-1.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="number"
                              min={0}
                              value={customCounts[member.id] ?? 0}
                              onChange={(e) =>
                                setCustomCounts((prev) => ({
                                  ...prev,
                                  [member.id]: Math.max(0, Number(e.target.value)),
                                }))
                              }
                              className="w-20 px-2.5 py-1.5 rounded-sm border border-brand-primary/40 bg-white text-center text-sm font-semibold tabular-nums focus:outline-none focus:border-brand-primary"
                            />
                            <span className="text-[11px] text-text-light">leads</span>
                          </div>
                        ) : checked ? (
                          <span className="px-3 py-1 rounded-full bg-brand-primary text-white text-xs font-semibold tabular-nums shrink-0">
                            +{alloc?.count || 0} leads
                          </span>
                        ) : (
                          <span className="text-[11px] text-text-light shrink-0">
                            Click to select
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Step 3: Clear Summary & Assign Action */}
            <div className="p-4 rounded-sm bg-bg-light border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-text-dark tabular-nums">
                  {totalToAssign > 0
                    ? `Assigning ${totalToAssign} lead${totalToAssign === 1 ? '' : 's'} to ${selectedIds.length} employee${selectedIds.length === 1 ? '' : 's'}`
                    : 'Select employees and lead count to assign'}
                </p>
                <p className="text-[11px] text-text-light tabular-nums">
                  {availablePool} available now • {Math.max(0, availablePool - totalToAssign)} will remain in pool
                </p>
              </div>
              <button
                type="button"
                disabled={assigning || totalToAssign <= 0}
                onClick={handleAssign}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <span>{assigning ? 'Assigning...' : 'Assign Leads Now'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Reassign & Retrieve */}
        <div className="space-y-5 self-start">
          {/* Reassign Uncalled Leads */}
          <div className="bg-white rounded-sm border border-border-subtle shadow-xs overflow-hidden">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center gap-2">
              <Repeat className="w-4 h-4 text-brand-primary" />
              <h3 className="text-sm font-medium text-text-dark">Reassign Between Employees</h3>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <p className="text-text-light leading-relaxed">
                Move <strong>Not Called</strong> leads directly to another employee. Followed-up and called leads stay untouched.
              </p>
              <div>
                <label className="font-medium text-text-dark block mb-1">From Employee</label>
                <select
                  value={reassignFromId}
                  onChange={(e) => setReassignFromId(e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:outline-none focus:border-brand-primary"
                >
                  <option value="">Select employee...</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-text-dark block mb-1">To Employee</label>
                <select
                  value={reassignToId}
                  onChange={(e) => setReassignToId(e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:outline-none focus:border-brand-primary"
                >
                  <option value="">Select new employee...</option>
                  {staff
                    .filter((s) => s.id !== reassignFromId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-text-dark block mb-1">
                  Count to Move (blank = all uncalled)
                </label>
                <input
                  type="number"
                  min={1}
                  value={reassignCount}
                  onChange={(e) => setReassignCount(e.target.value)}
                  placeholder="e.g. 15"
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>
              <button
                type="button"
                disabled={reassigning || !reassignFromId || !reassignToId}
                onClick={handleReassign}
                className="w-full py-2.5 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                {reassigning ? 'Reassigning...' : 'Reassign Uncalled Leads'}
              </button>
            </div>
          </div>

          {/* Retrieve Uncalled Leads */}
          <div className="bg-white rounded-sm border border-border-subtle shadow-xs overflow-hidden">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-brand-accent" />
              <h3 className="text-sm font-medium text-text-dark">Retrieve Uncalled Leads</h3>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-text-light leading-relaxed">
                Pull leads with status <strong>Not Called</strong> back into the unassigned pool so they can be split again later.
              </p>
              <div>
                <label className="font-medium text-text-dark block mb-1">From Staff Member</label>
                <select
                  value={retrieveEmpId}
                  onChange={(e) => setRetrieveEmpId(e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:outline-none focus:border-brand-primary"
                >
                  <option value="ALL">All Staff Members</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-text-dark block mb-1">
                  Count to Retrieve (blank = all uncalled)
                </label>
                <input
                  type="number"
                  min={1}
                  value={retrieveCount}
                  onChange={(e) => setRetrieveCount(e.target.value)}
                  placeholder="e.g. 10"
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>
              <button
                type="button"
                disabled={retrieving}
                onClick={handleRetrieve}
                className="w-full py-2.5 rounded-sm bg-brand-accent hover:bg-brand-blue-light text-white font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                {retrieving ? 'Retrieving...' : 'Retrieve Back to Pool'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
