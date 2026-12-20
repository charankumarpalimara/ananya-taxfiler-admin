import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import SubmissionDetailModal from '@/components/SubmissionDetailModal';
import {
  Calendar as CalendarIcon,
  Clock,
  RefreshCw,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Mail,
  Phone,
} from 'lucide-react';
import { Submission, SubmissionStatus } from '@/types';
import { SubmissionsService } from '@/services/submissions.service';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Parse a scheduledDate string into a local YYYY-MM-DD key without timezone shifts.
 */
function toDateKey(dateStr?: string): string | null {
  if (!dateStr || dateStr === 'Not Scheduled') return null;
  const isoMatch = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return null;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function CalendarPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => formatKey(today), [today]);

  const [currentMonth, setCurrentMonth] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const fetchData = async () => {
    try {
      setIsRefreshing(true);
      const data = await SubmissionsService.getSubmissions();
      setSubmissions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const scheduledList = useMemo(() => {
    return (Array.isArray(submissions) ? submissions : []).filter(
      (s) => s.scheduledDate && s.scheduledDate !== 'Not Scheduled'
    );
  }, [submissions]);

  // Group scheduled appointments by YYYY-MM-DD
  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, Submission[]>();
    scheduledList.forEach((item) => {
      const key = toDateKey(item.scheduledDate);
      if (!key) return;
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    });
    return map;
  }, [scheduledList]);

  // Build 42-day (6-week) calendar grid for currentMonth
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const cells: { date: Date; key: string; inCurrentMonth: boolean }[] = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, daysInPrevMonth - i);
      cells.push({ date: d, key: formatKey(d), inCurrentMonth: false });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({ date: d, key: formatKey(d), inCurrentMonth: true });
    }

    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day++) {
      const d = new Date(year, month + 1, day);
      cells.push({ date: d, key: formatKey(d), inCurrentMonth: false });
    }

    return cells;
  }, [currentMonth]);

  const selectedDayAppointments = useMemo(() => {
    return appointmentsByDate.get(selectedDateKey) || [];
  }, [appointmentsByDate, selectedDateKey]);

  const selectedDateLabel = useMemo(() => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return dt.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedDateKey]);

  const monthLabel = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDateKey(formatKey(now));
  };

  const newCount = scheduledList.filter((s) => (s.status || 'New').toLowerCase() === 'new').length;
  const activeCount = scheduledList.filter((s) => {
    const st = (s.status || '').toLowerCase();
    return st === 'in progress' || st === 'contacted';
  }).length;
  const completedCount = scheduledList.filter(
    (s) => (s.status || '').toLowerCase() === 'completed'
  ).length;

  const stats = [
    {
      label: 'Total Scheduled',
      value: scheduledList.length,
      icon: CalendarIcon,
      iconBg: 'bg-brand-primary/10 text-brand-primary',
    },
    {
      label: 'New Bookings',
      value: newCount,
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'In Progress',
      value: activeCount,
      icon: RefreshCw,
      iconBg: 'bg-brand-accent/10 text-brand-accent',
    },
    {
      label: 'Completed',
      value: completedCount,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-700',
    },
  ];

  const getStatusColor = (status?: string) => {
    switch (status?.toLowerCase()) {
      case 'new':
        return 'bg-brand-primary/10 text-brand-primary border-brand-primary/25';
      case 'completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'in progress':
      case 'contacted':
        return 'bg-brand-accent/10 text-brand-accent border-brand-accent/20';
      default:
        return 'bg-bg-subtle text-text-mid border-border-subtle';
    }
  };

  return (
    <AdminLayout title="Consultation Schedule & Calendar" onRefresh={fetchData} isRefreshing={isRefreshing}>
      <div className="space-y-5">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-medium text-text-dark font-heading">
              Consultation Calendar
            </h2>
            <p className="text-xs text-text-light mt-0.5">
              Interactive monthly view of scheduled CPA appointments and client bookings.
            </p>
          </div>
          <button
            onClick={fetchData}
            disabled={isRefreshing}
            type="button"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-white hover:bg-bg-light text-text-dark text-xs font-medium border border-border-subtle shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-brand-primary' : 'text-text-light'}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Schedule'}</span>
          </button>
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

        {/* Calendar + Selected Day Agenda */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Monthly Calendar Grid */}
          <div className="lg:col-span-8 bg-white rounded-sm border border-border-subtle shadow-sm overflow-hidden">
            {/* Calendar Controls */}
            <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CalendarIcon className="w-4 h-4 text-brand-primary" />
                <h3 className="text-base font-medium text-text-dark font-heading">
                  {monthLabel}
                </h3>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToday}
                  className="px-3 py-1.5 rounded-sm bg-bg-light hover:bg-bg-subtle border border-border-subtle text-xs font-medium text-text-dark transition-colors cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  title="Previous Month"
                  className="p-1.5 rounded-sm bg-bg-light hover:bg-bg-subtle border border-border-subtle text-text-dark transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  title="Next Month"
                  className="p-1.5 rounded-sm bg-bg-light hover:bg-bg-subtle border border-border-subtle text-text-dark transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 border-b border-border-subtle bg-bg-light">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-2.5 text-center text-[11px] font-medium uppercase tracking-wider text-text-light"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 divide-x divide-y divide-border-subtle">
              {calendarDays.map((cell) => {
                const dayEvents = appointmentsByDate.get(cell.key) || [];
                const isToday = cell.key === todayKey;
                const isSelected = cell.key === selectedDateKey;

                return (
                  <div
                    key={cell.key}
                    onClick={() => setSelectedDateKey(cell.key)}
                    className={`min-h-[88px] sm:min-h-[104px] p-2 transition-colors cursor-pointer flex flex-col justify-between ${
                      !cell.inCurrentMonth ? 'bg-bg-light/60 text-text-light/60' : 'bg-white hover:bg-bg-light/70'
                    } ${isSelected ? 'ring-2 ring-inset ring-brand-primary bg-brand-primary/[0.03]' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-6 h-6 rounded-sm text-xs flex items-center justify-center tabular-nums ${
                          isToday
                            ? 'bg-brand-primary text-white font-medium'
                            : isSelected
                              ? 'text-brand-primary font-medium'
                              : cell.inCurrentMonth
                                ? 'text-text-dark'
                                : 'text-text-light/60'
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="text-[10px] font-medium text-brand-primary tabular-nums">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 space-y-1">
                      {dayEvents.slice(0, 2).map((evt) => (
                        <button
                          key={evt.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDateKey(cell.key);
                            setSelectedSubmission(evt);
                          }}
                          className="w-full text-left px-1.5 py-0.5 rounded-sm bg-brand-primary/10 hover:bg-brand-primary hover:text-white text-brand-primary text-[10px] font-medium truncate transition-colors cursor-pointer block"
                          title={`${evt.clientName}${evt.scheduledTime ? ` • ${evt.scheduledTime}` : ''}`}
                        >
                          {evt.clientName}
                        </button>
                      ))}
                      {dayEvents.length > 2 && (
                        <span className="text-[10px] text-text-mid font-medium px-1 block">
                          +{dayEvents.length - 2} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Panel: Selected Day Agenda + Upcoming */}
          <div className="lg:col-span-4 space-y-5">
            {/* Selected Day Card */}
            <div className="bg-white rounded-sm border border-border-subtle shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-medium text-text-dark font-heading">
                    {selectedDateLabel}
                  </h3>
                  <p className="text-[11px] text-text-light mt-0.5">
                    {selectedDayAppointments.length} appointment{selectedDayAppointments.length === 1 ? '' : 's'} scheduled
                  </p>
                </div>
                {selectedDateKey === todayKey && (
                  <span className="px-2 py-0.5 rounded-sm bg-brand-primary/10 text-brand-primary text-[10px] font-medium border border-brand-primary/25">
                    Today
                  </span>
                )}
              </div>

              <div className="p-4 space-y-3">
                {selectedDayAppointments.length === 0 ? (
                  <div className="py-8 text-center space-y-1.5">
                    <CalendarIcon className="w-7 h-7 text-text-light/50 mx-auto" />
                    <p className="text-xs font-medium text-text-dark">No appointments on this day</p>
                    <p className="text-[11px] text-text-light">Select another highlighted date on the calendar.</p>
                  </div>
                ) : (
                  selectedDayAppointments.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedSubmission(item)}
                      className="p-3.5 rounded-sm bg-bg-light hover:bg-white border border-border-subtle hover:border-brand-primary/50 hover:shadow-xs transition-all cursor-pointer group space-y-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-sm bg-brand-primary text-white flex items-center justify-center font-medium text-xs shrink-0">
                            {item.clientName?.[0]?.toUpperCase() || 'C'}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-text-dark group-hover:text-brand-primary truncate">
                              {item.clientName}
                            </p>
                            <p className="text-[11px] text-text-mid tabular-nums">
                              {item.scheduledTime || 'Time TBD'}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-sm text-[10px] font-medium border shrink-0 ${getStatusColor(item.status)}`}>
                          {item.status || 'New'}
                        </span>
                      </div>

                      <div className="flex flex-col gap-0.5 text-[11px] text-text-mid">
                        <span className="flex items-center gap-1.5 truncate">
                          <Mail className="w-3 h-3 text-brand-primary shrink-0" />
                          <span className="truncate">{item.email}</span>
                        </span>
                        {item.phone && (
                          <span className="flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-text-mid shrink-0" />
                            <span>{item.phone}</span>
                          </span>
                        )}
                      </div>

                      <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-[11px]">
                        <span className="text-text-light truncate max-w-[160px]">
                          {(item.services || ['Consultation']).join(', ')}
                        </span>
                        <span className="text-brand-primary font-medium flex items-center gap-1 shrink-0 group-hover:underline">
                          Details <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Upcoming Scheduled List */}
            <div className="bg-white rounded-sm border border-border-subtle shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between">
                <h3 className="text-sm font-medium text-text-dark font-heading">
                  All Upcoming ({scheduledList.length})
                </h3>
              </div>
              <div className="p-4 space-y-2.5 min-h-[340px] max-h-[420px] overflow-y-auto">
                {scheduledList.length === 0 ? (
                  <p className="text-xs text-text-light text-center py-12">No scheduled bookings yet.</p>
                ) : (
                  scheduledList.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        const key = toDateKey(item.scheduledDate);
                        if (key) {
                          const [y, m] = key.split('-').map(Number);
                          setCurrentMonth(new Date(y, (m || 1) - 1, 1));
                          setSelectedDateKey(key);
                        }
                        setSelectedSubmission(item);
                      }}
                      className="p-2.5 rounded-sm bg-bg-light hover:bg-white border border-border-subtle hover:border-brand-primary/40 transition-all cursor-pointer flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-text-dark truncate">{item.clientName}</p>
                        <p className="text-[11px] text-text-mid truncate">
                          {item.scheduledDate}{item.scheduledTime ? ` • ${item.scheduledTime}` : ''}
                        </p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-sm text-[10px] font-medium border shrink-0 ${getStatusColor(item.status)}`}>
                        {item.status || 'New'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectedSubmission && (
        <SubmissionDetailModal
          submission={selectedSubmission}
          onClose={() => setSelectedSubmission(null)}
          onUpdateStatus={async (id: string, status: SubmissionStatus, staffNote?: string) => {
            await SubmissionsService.updateSubmission(id, { status, staffNote });
            fetchData();
          }}
          onDelete={async (id: string) => {
            await SubmissionsService.deleteSubmission(id);
            fetchData();
          }}
        />
      )}
    </AdminLayout>
  );
}
