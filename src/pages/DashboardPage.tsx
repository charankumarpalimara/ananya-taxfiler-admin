import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import KPICards from '@/components/KPICards';
import { StatCard, StatsGrid } from '@/components/StatCard';
import CallingOperationsChart from '@/components/CallingOperationsChart';
import DashboardCharts from '@/components/DashboardCharts';
import SubmissionDetailModal from '@/components/SubmissionDetailModal';
import NewSubmissionModal from '@/components/NewSubmissionModal';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Inbox, Users, FileText, RefreshCw, FileSpreadsheet, PhoneCall, CheckCircle2, ListChecks } from 'lucide-react';
import { Submission, Registration, UserDocument, SubmissionStatus } from '@/types';
import { SubmissionsService } from '@/services/submissions.service';
import { DashboardService, DashboardCallSummary } from '@/services/dashboard.service';
import { AuthService } from '@/services/auth.service';

export default function DashboardPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [documents, setDocuments] = useState<UserDocument[]>([]);
  const [callSummary, setCallSummary] = useState<DashboardCallSummary>({
    totalSheets: 0,
    totalLeads: 0,
    assignedLeads: 0,
    remainingPool: 0,
    calledLeads: 0,
    interestedLeads: 0,
    totalLogs: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [duration, setDuration] = useState<'all' | '7d' | '30d' | '6m' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const currentUser = AuthService.getUser();

  const dateBounds = useMemo(() => {
    if (duration === 'all') return { start: null as number | null, end: null as number | null };
    if (duration === 'custom') {
      const start = customStartDate ? new Date(`${customStartDate}T00:00:00`).getTime() : null;
      const end = customEndDate ? new Date(`${customEndDate}T23:59:59.999`).getTime() : null;
      return {
        start: start !== null && !isNaN(start) ? start : null,
        end: end !== null && !isNaN(end) ? end : null,
      };
    }
    const now = new Date();
    let start: number;
    if (duration === '7d') {
      start = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    } else if (duration === '30d') {
      start = now.getTime() - 30 * 24 * 60 * 60 * 1000;
    } else {
      start = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate()).getTime();
    }
    return { start, end: null };
  }, [duration, customStartDate, customEndDate]);

  const filterByDuration = <T extends { createdAt?: string }>(items: T[]): T[] => {
    if (dateBounds.start === null && dateBounds.end === null) return items;
    return items.filter((item) => {
      if (!item.createdAt) return true;
      const t = new Date(item.createdAt).getTime();
      if (isNaN(t)) return true;
      if (dateBounds.start !== null && t < dateBounds.start) return false;
      if (dateBounds.end !== null && t > dateBounds.end) return false;
      return true;
    });
  };

  const subsList = useMemo(
    () => filterByDuration(Array.isArray(submissions) ? submissions : []),
    [submissions, dateBounds]
  );
  const regsList = useMemo(
    () => filterByDuration(Array.isArray(registrations) ? registrations : []),
    [registrations, dateBounds]
  );
  const docsList = useMemo(
    () => filterByDuration(Array.isArray(documents) ? documents : []),
    [documents, dateBounds]
  );
  const recentSubmissions = subsList.slice(0, 4);

  const fetchData = async () => {
    try {
      setIsRefreshing(true);
      const dashboard = await DashboardService.getDashboard({
        duration,
        startDate: duration === 'custom' ? customStartDate || undefined : undefined,
        endDate: duration === 'custom' ? customEndDate || undefined : undefined,
      });

      setSubmissions(dashboard.submissions || []);
      setRegistrations(dashboard.registrations || []);
      setDocuments(dashboard.documents || []);
      if (dashboard.callSummary) {
        setCallSummary(dashboard.callSummary);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [duration, customStartDate, customEndDate]);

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

  return (
    <AdminLayout
      title="Executive Overview"
      onRefresh={fetchData}
      isRefreshing={isRefreshing}
    >
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
            Welcome, {currentUser.name}
          </h2>
          <p className="text-xs sm:text-sm text-text-light mt-0.5">
            Here&apos;s what&apos;s happening across your client submissions, appointments, and documents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value as 'all' | '7d' | '30d' | '6m' | 'custom')}
            aria-label="Time duration"
            className="px-3 py-2 rounded-sm bg-white border border-border-subtle text-xs font-medium text-text-dark shadow-xs focus:outline-none focus:border-brand-primary cursor-pointer"
          >
            <option value="all">All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="6m">Last 6 Months</option>
            <option value="custom">Custom Date</option>
          </select>

          {duration === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={customStartDate}
                max={customEndDate || undefined}
                onChange={(e) => setCustomStartDate(e.target.value)}
                aria-label="Start date"
                className="px-2.5 py-1.5 rounded-sm bg-white border border-border-subtle text-xs text-text-dark shadow-xs focus:outline-none focus:border-brand-primary"
              />
              <span className="text-xs text-text-light">to</span>
              <input
                type="date"
                value={customEndDate}
                min={customStartDate || undefined}
                onChange={(e) => setCustomEndDate(e.target.value)}
                aria-label="End date"
                className="px-2.5 py-1.5 rounded-sm bg-white border border-border-subtle text-xs text-text-dark shadow-xs focus:outline-none focus:border-brand-primary"
              />
            </div>
          )}

          <button
            type="button"
            onClick={fetchData}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-white ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <KPICards submissions={subsList} registrations={regsList} />

      {/* Calling Operations Summary */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-medium text-text-dark font-heading">
            Calling Operations
          </h3>
          <Link
            to="/call-assign/logs"
            className="text-xs font-medium text-brand-primary hover:text-brand-secondary inline-flex items-center gap-1"
          >
            View Call Logs <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <StatsGrid>
          <StatCard
            label="Total Leads"
            value={callSummary.totalLeads}
            icon={FileSpreadsheet}
            tone="navy"
            subtext={`${callSummary.totalSheets} sheet${callSummary.totalSheets === 1 ? '' : 's'}`}
          />
          <StatCard
            label="Assigned"
            value={callSummary.assignedLeads}
            icon={ListChecks}
            tone="primary"
            subtext={`${callSummary.remainingPool} in pool`}
          />
          <StatCard
            label="Called"
            value={callSummary.calledLeads}
            icon={PhoneCall}
            tone="amber"
            subtext={
              callSummary.totalLeads > 0
                ? `${Math.round((callSummary.calledLeads / callSummary.totalLeads) * 100)}% completed`
                : '0% completed'
            }
          />
          <StatCard
            label="Interested"
            value={callSummary.interestedLeads}
            icon={CheckCircle2}
            tone="emerald"
            subtext={`${callSummary.totalLogs} call logs`}
          />
        </StatsGrid>

        <CallingOperationsChart callSummary={callSummary} />
      </div>

      {/* Analytics Graphs & Charts */}
      <DashboardCharts
        submissions={subsList}
        registrations={regsList}
        documents={docsList}
      />

      {/* Split Section: Left (Recent Submissions) + Right (Portal Signups & Tax Documents) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Side: Recent Form Submissions & Bookings */}
        <div className="lg:col-span-7 bg-white rounded-sm border border-border-subtle shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-medium text-text-dark font-heading">
                Recent Form Submissions &amp; Bookings
              </h3>
              <p className="text-xs text-text-light">
                Live feed of incoming consultations from the website
              </p>
            </div>
            <Link
              to="/submissions"
              className="text-xs font-medium text-brand-primary hover:text-brand-secondary flex items-center gap-1 shrink-0"
            >
              View all ({subsList.length}) <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="py-10 text-center text-xs text-text-light">Loading submissions...</div>
            ) : recentSubmissions.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Inbox className="w-6 h-6 text-text-light mx-auto" />
                <p className="text-xs text-text-light">No form submissions yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {recentSubmissions.map((item) => {
                  const statusColor =
                    item.status === 'New'
                      ? 'bg-brand-primary/10 text-brand-primary border-brand-primary/25'
                      : item.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : item.status === 'In Progress'
                          ? 'bg-brand-accent/10 text-brand-accent border-brand-accent/20'
                          : 'bg-bg-subtle text-text-mid border-border-subtle';

                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedSubmission(item)}
                      className="p-4 rounded-sm bg-white border border-slate-200/90 shadow-xs hover:border-brand-primary/50 hover:shadow-md transition-all duration-200 cursor-pointer group flex flex-col justify-between gap-3.5 text-xs"
                    >
                      {/* Card Top: Client & Status */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-sm bg-brand-primary text-white flex items-center justify-center font-medium text-sm shrink-0 shadow-xs">
                            {item.clientName?.[0]?.toUpperCase() || 'C'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-text-dark group-hover:text-brand-primary transition-colors truncate">
                              {item.clientName}
                            </p>
                            <p className="text-xs text-text-mid truncate">{item.email}</p>
                          </div>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-sm text-[11px] font-medium border shrink-0 ${statusColor}`}>
                          {item.status || 'New'}
                        </span>
                      </div>

                      {/* Card Middle: Services */}
                      <div className="flex flex-wrap gap-1.5">
                        {(item.services && item.services.length > 0 ? item.services : ['General Inquiry'])
                          .slice(0, 2)
                          .map((srv, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-0.5 rounded-sm bg-bg-light border border-border-subtle text-text-dark text-[11px] truncate max-w-[150px]"
                            >
                              {srv}
                            </span>
                          ))}
                      </div>

                      {/* Card Footer: Date/Time Column + Action */}
                      <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <Calendar className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                          {item.scheduledDate && item.scheduledDate !== 'Not Scheduled' ? (
                            <div className="flex flex-col min-w-0">
                              <span className="font-medium text-text-dark leading-tight truncate">
                                {item.scheduledDate}
                              </span>
                              {item.scheduledTime && (
                                <span className="text-text-light tabular-nums leading-tight mt-0.5 truncate">
                                  {item.scheduledTime}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-text-light">Not Scheduled</span>
                          )}
                        </div>

                        <span className="text-brand-primary font-medium flex items-center gap-1 shrink-0 group-hover:underline">
                          Details <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Portal Signups & Recent Tax Documents */}
        <div className="lg:col-span-5 space-y-5">
          {/* Portal Registrations Card */}
          <div className="bg-white rounded-sm border border-border-subtle shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-sm bg-brand-accent/10 text-brand-accent flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-text-dark font-heading">Recent Portal Signups</h3>
                  <p className="text-[11px] text-text-light">Newly registered portal accounts</p>
                </div>
              </div>
              <Link
                to="/registrations"
                className="text-xs font-medium text-brand-primary hover:text-brand-secondary flex items-center gap-1 shrink-0"
              >
                Manage ({regsList.length}) <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-4 space-y-2.5">
              {regsList.length === 0 ? (
                <p className="text-xs text-text-light text-center py-4">No portal signups yet.</p>
              ) : (
                regsList.slice(0, 3).map((reg) => (
                  <div
                    key={reg.id}
                    className="p-3 rounded-sm bg-bg-light border border-border-subtle flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-sm bg-brand-accent text-white flex items-center justify-center font-medium text-xs shrink-0">
                        {reg.firstName?.[0]?.toUpperCase() || reg.fullName?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-text-dark truncate">{reg.fullName}</p>
                        <p className="text-[11px] text-text-mid truncate">{reg.email}</p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-sm text-[10px] font-medium border shrink-0 ${reg.portalStatus === 'Verified'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-brand-primary/10 text-brand-primary border-brand-primary/25'
                        }`}
                    >
                      {reg.portalStatus || 'Pending'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Tax Documents Card */}
          <div className="bg-white rounded-sm border border-border-subtle shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-sm bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-text-dark font-heading">Recent Tax Documents</h3>
                  <p className="text-[11px] text-text-light">Latest W-2s, 1099s &amp; IDs uploaded</p>
                </div>
              </div>
              <Link
                to="/documents"
                className="text-xs font-medium text-brand-primary hover:text-brand-secondary flex items-center gap-1 shrink-0"
              >
                Review ({docsList.length}) <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-4 space-y-2.5">
              {docsList.length === 0 ? (
                <p className="text-xs text-text-light text-center py-4">No tax documents uploaded yet.</p>
              ) : (
                docsList.slice(0, 3).map((doc) => (
                  <Link
                    key={doc.id}
                    to="/documents"
                    className="p-3 rounded-sm bg-bg-light hover:bg-white border border-border-subtle hover:border-brand-primary/40 transition-all flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-text-dark truncate">{doc.fileName}</p>
                      <p className="text-[11px] text-text-mid truncate">
                        {doc.user?.fullName || 'Portal User'} • {doc.documentType}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-sm text-[10px] font-medium border shrink-0 ${doc.status === 'Approved'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : doc.status === 'Rejected'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-brand-primary/10 text-brand-primary border-brand-primary/25'
                        }`}
                    >
                      {doc.status || 'Pending'}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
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
