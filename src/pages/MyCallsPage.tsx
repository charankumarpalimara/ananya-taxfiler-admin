import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import { StatCard, StatsGrid } from '@/components/StatCard';
import {
  CallAssignService,
  CallLeadRecord,
  CallStatusRecord,
} from '@/services/callAssign.service';
import { RbacService, StaffMember } from '@/services/rbac.service';
import { useAuth } from '@/hooks/useAuth';
import {
  PhoneCall,
  PhoneMissed,
  CalendarClock,
  Clock,
  CheckCircle2,
  ListChecks,
  MapPin,
  Mail,
  Repeat,
  X,
} from 'lucide-react';

const formatDuration = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function MyCallsPage() {
  const { user } = useAuth();
  const isAdmin =
    user?.isMainAdmin ||
    ['super admin', 'superadmin', 'admin'].includes(String(user?.role || '').toLowerCase());

  const [calls, setCalls] = useState<CallLeadRecord[]>([]);
  const [statuses, setStatuses] = useState<CallStatusRecord[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [empFilter, setEmpFilter] = useState<string>(isAdmin ? 'ALL' : '');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  useEffect(() => {
    CallAssignService.getStatuses()
      .then((data) => setStatuses(data))
      .catch((err) => console.error('Failed to load call statuses:', err));
  }, []);

  // Active call modal
  const [activeLead, setActiveLead] = useState<CallLeadRecord | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [outcomeStatus, setOutcomeStatus] = useState('Connected');
  const [followUpDate, setFollowUpDate] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Quick reassign modal
  const [reassignLead, setReassignLead] = useState<CallLeadRecord | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState('');
  const [reassigning, setReassigning] = useState(false);

  const handleConfirmReassign = async () => {
    if (!reassignLead || !reassignTargetId) return;
    setReassigning(true);
    try {
      await CallAssignService.reassignLeads({
        leadIds: [reassignLead.id],
        toEmpId: reassignTargetId,
      });
      setReassignLead(null);
      setReassignTargetId('');
      await fetchCalls();
    } catch (err) {
      console.error(err);
    } finally {
      setReassigning(false);
    }
  };

  const fetchCalls = async () => {
    setLoading(true);
    try {
      const [callList, staffList] = await Promise.all([
        CallAssignService.getMyCalls({
          empId: isAdmin ? empFilter : undefined,
          status: statusFilter,
        }),
        isAdmin ? RbacService.getStaff() : Promise.resolve([]),
      ]);
      setCalls(callList);
      if (isAdmin) setStaff(staffList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalls();
  }, [empFilter, statusFilter]);

  useEffect(() => {
    if (!activeLead) return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [activeLead]);

  const startCall = (lead: CallLeadRecord) => {
    setActiveLead(lead);
    setElapsedSec(0);
    setOutcomeStatus(lead.status === 'Not Called' ? 'Connected' : lead.status);
    setFollowUpDate(lead.followUpDate || '');
    setNote(lead.note || '');
  };

  const handleComplete = async () => {
    if (!activeLead) return;
    setSaving(true);
    try {
      await CallAssignService.completeCall({
        leadId: activeLead.id,
        newStatus: outcomeStatus,
        followUpDate: followUpDate || null,
        note,
        durationSec: elapsedSec,
      });
      setActiveLead(null);
      await fetchCalls();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const counts = useMemo(
    () => ({
      total: calls.length,
      pending: calls.filter((c) => c.status === 'Not Called').length,
      followUp: calls.filter((c) => c.status === 'Follow Up' || c.status === 'Callback').length,
      interested: calls.filter((c) => c.status === 'Interested' || c.status === 'Converted').length,
    }),
    [calls]
  );

  const columns: Column<CallLeadRecord>[] = [
    {
      key: 'name',
      header: 'Lead',
      cell: (lead) => (
        <div className="py-0.5 min-w-[170px]">
          <p className="text-sm font-semibold text-text-dark">{lead.name}</p>
          <p className="font-mono text-xs text-brand-accent font-medium mt-0.5">{lead.phone}</p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact & Location',
      cell: (lead) => (
        <div className="space-y-1 text-xs text-text-mid min-w-[160px]">
          {lead.email && (
            <p className="flex items-center gap-1.5 truncate max-w-[210px]" title={lead.email}>
              <Mail className="w-3.5 h-3.5 text-text-light shrink-0" />
              {lead.email}
            </p>
          )}
          {lead.location && (
            <p className="flex items-center gap-1.5 truncate max-w-[210px]" title={lead.location}>
              <MapPin className="w-3.5 h-3.5 text-text-light shrink-0" />
              {lead.location}
            </p>
          )}
          {!lead.email && !lead.location && <span className="text-text-light">—</span>}
        </div>
      ),
    },
    {
      key: 'assignedToName',
      header: 'Employee',
      cell: (lead) => (
        <span className="text-sm font-medium text-text-dark whitespace-nowrap">
          {lead.assignedToName || 'Unassigned'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (lead) => {
        const stColor =
          statuses.find((s) => s.name.toLowerCase() === String(lead.status || '').toLowerCase())
            ?.color || '#D48316';
        return (
          <div className="space-y-1 whitespace-nowrap">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide border shadow-2xs"
              style={{
                backgroundColor: `${stColor}1A`,
                borderColor: `${stColor}66`,
                color: stColor,
              }}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: stColor }}
              />
              {lead.status}
            </span>
            {lead.followUpDate && (
              <p className="text-[11px] text-brand-primary font-medium">
                Follow-up: {lead.followUpDate}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'note',
      header: 'Notes',
      cell: (lead) => (
        <span className="text-xs text-text-mid max-w-[220px] truncate block" title={lead.note}>
          {lead.note || '—'}
        </span>
      ),
    },
    {
      key: 'sheetName',
      header: 'Sheet',
      cell: (lead) => (
        <span className="text-xs text-text-mid whitespace-nowrap">{lead.sheetName || '—'}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      cell: (lead) => (
        <div className="inline-flex items-center gap-2 whitespace-nowrap">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setReassignLead(lead);
                setReassignTargetId('');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-bg-light hover:bg-bg-subtle border border-border-subtle text-text-dark text-xs font-medium transition-colors cursor-pointer"
              title="Reassign lead to another employee"
            >
              <Repeat className="w-3.5 h-3.5 text-brand-primary" />
              Reassign
            </button>
          )}
          <button
            type="button"
            onClick={() => startCall(lead)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            Start Call
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout onRefresh={fetchCalls} isRefreshing={loading}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
            My Calls Queue
          </h2>
          <p className="text-xs sm:text-sm text-text-light mt-0.5">
            Track assigned leads, dial contacts, record call outcomes, and schedule follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <select
              value={empFilter}
              onChange={(e) => setEmpFilter(e.target.value)}
              className="px-3 py-2 rounded-sm bg-white border border-border-subtle text-xs font-medium text-text-dark cursor-pointer focus:outline-none focus:border-brand-primary"
            >
              <option value="ALL">All Staff Queues</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-sm bg-white border border-border-subtle text-xs font-medium text-text-dark cursor-pointer focus:outline-none focus:border-brand-primary"
          >
            <option value="All">All Statuses</option>
            {statuses.map((st) => (
              <option key={st.id} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stats */}
      <StatsGrid>
        <StatCard
          label="Total in Queue"
          value={counts.total}
          icon={ListChecks}
          tone="navy"
          subtext="Assigned leads loaded"
        />
        <StatCard
          label="Not Called"
          value={counts.pending}
          icon={PhoneMissed}
          tone="amber"
          subtext="Waiting for first dial"
        />
        <StatCard
          label="Follow Up / Callback"
          value={counts.followUp}
          icon={CalendarClock}
          tone="primary"
          subtext="Scheduled callbacks"
        />
        <StatCard
          label="Interested / Converted"
          value={counts.interested}
          icon={CheckCircle2}
          tone="emerald"
          subtext="Positive outcomes"
        />
      </StatsGrid>

      {/* Call Queue Table */}
      <DataTable
        data={calls}
        columns={columns}
        getRowId={(lead) => lead.id}
        searchKeys={['name', 'phone', 'email', 'location', 'assignedToName', 'sheetName', 'note']}
        searchPlaceholder="Search by lead, phone, email, employee, or sheet..."
        emptyMessage={loading ? 'Loading call queue...' : 'No assigned calls in this queue'}
        emptySubtext="Use Give Data / Assign to distribute leads from uploaded sheets."
        footerLabel="Ananya Tax Co • My Calls Queue"
      />

      {/* Quick Reassign Modal */}
      {reassignLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="px-5 py-3.5 bg-bg-light border-b border-border-subtle flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-brand-primary" />
                <h3 className="text-sm font-semibold text-text-dark">Reassign Lead</h3>
              </div>
              <button
                type="button"
                onClick={() => setReassignLead(null)}
                className="p-1 text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-sm bg-bg-light border border-border-subtle">
                <p className="text-sm font-semibold text-text-dark">{reassignLead.name}</p>
                <p className="text-text-mid mt-0.5">
                  Currently assigned to{' '}
                  <strong className="text-text-dark">
                    {reassignLead.assignedToName || 'Unassigned'}
                  </strong>
                </p>
              </div>
              <div>
                <label className="font-medium text-text-dark block mb-1">New Employee</label>
                <select
                  value={reassignTargetId}
                  onChange={(e) => setReassignTargetId(e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-white border border-border-subtle text-text-dark font-medium focus:outline-none focus:border-brand-primary cursor-pointer"
                >
                  <option value="">Select employee...</option>
                  {staff
                    .filter((s) => s.id !== reassignLead.assignedTo)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReassignLead(null)}
                  className="px-3.5 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={reassigning || !reassignTargetId}
                  onClick={handleConfirmReassign}
                  className="px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white font-medium cursor-pointer disabled:opacity-50"
                >
                  {reassigning ? 'Moving...' : 'Confirm Reassign'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Call Logger Modal */}
      {activeLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-brand-accent text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium">{activeLead.name}</h3>
                <a href={`tel:${activeLead.phone}`} className="text-xs font-mono text-brand-gold-light hover:underline">
                  {activeLead.phone}
                </a>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-white/15 font-mono text-xs tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDuration(elapsedSec)}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveLead(null)}
                  className="p-1 text-white/70 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-dark block mb-1">Call Outcome Status</label>
                <select
                  value={outcomeStatus}
                  onChange={(e) => setOutcomeStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark font-medium focus:outline-none focus:border-brand-primary"
                >
                  {statuses.filter((st) => st.isActive !== false).map((st) => (
                    <option key={st.id} value={st.name}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-medium text-text-dark block mb-1">
                  Follow-Up Date (optional)
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="font-medium text-text-dark block mb-1">Call Notes</label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Summarize the conversation and next steps..."
                  className="w-full px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setActiveLead(null)}
                  className="px-4 py-2 rounded-sm border border-border-subtle text-text-dark hover:bg-bg-light cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleComplete}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white font-medium cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Complete & Save Call'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
