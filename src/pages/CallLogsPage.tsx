import React, { useState, useEffect } from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import {
  CallAssignService,
  CallLogRecord,
  CallStatusRecord,
} from '@/services/callAssign.service';
import { Search, Clock, History } from 'lucide-react';

const formatDuration = (sec: number) => {
  const m = Math.floor((sec || 0) / 60);
  const s = (sec || 0) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function CallLogsPage() {
  const [logs, setLogs] = useState<CallLogRecord[]>([]);
  const [statuses, setStatuses] = useState<CallStatusRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    CallAssignService.getStatuses()
      .then((data) => setStatuses(data))
      .catch((err) => console.error('Failed to load call statuses:', err));
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await CallAssignService.getCallLogs({
        status: statusFilter,
        search: search.trim() || undefined,
      });
      setLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [statusFilter]);

  const columns: Column<CallLogRecord>[] = [
    {
      key: 'createdAt',
      header: 'Date & Time',
      cell: (row) => (
        <div className="whitespace-nowrap py-0.5">
          <p className="text-sm font-semibold text-text-dark">
            {new Date(row.createdAt).toLocaleDateString()}
          </p>
          <p className="text-xs text-text-mid tabular-nums mt-0.5">
            {new Date(row.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
      ),
    },
    {
      key: 'leadName',
      header: 'Lead',
      cell: (row) => (
        <div className="py-0.5 min-w-[160px]">
          <p className="text-sm font-semibold text-text-dark">{row.leadName}</p>
          <p className="font-mono text-xs text-text-mid mt-0.5">{row.phone}</p>
        </div>
      ),
    },
    {
      key: 'empName',
      header: 'Employee',
      cell: (row) => (
        <span className="text-sm font-semibold text-brand-accent whitespace-nowrap">
          {row.empName}
        </span>
      ),
    },
    {
      key: 'toStatus',
      header: 'Status Change',
      cell: (row) => {
        const toColor =
          statuses.find((s) => s.name.toLowerCase() === String(row.toStatus || '').toLowerCase())
            ?.color || '#D48316';
        return (
          <div className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className="px-2 py-0.5 rounded-sm bg-slate-100 text-slate-600 text-xs font-medium border border-slate-200">
              {row.fromStatus}
            </span>
            <span className="text-slate-400 font-bold text-sm">→</span>
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide shadow-2xs border"
              style={{
                backgroundColor: `${toColor}1A`,
                borderColor: `${toColor}66`,
                color: toColor,
              }}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: toColor }}
              />
              {row.toStatus}
            </span>
          </div>
        );
      },
    },
    {
      key: 'durationSec',
      header: 'Duration',
      cell: (row) => (
        <span className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-text-dark tabular-nums whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-text-light" />
          {formatDuration(row.durationSec)}
        </span>
      ),
    },
    {
      key: 'note',
      header: 'Notes',
      cell: (row) => (
        <span
          className="text-sm text-text-mid max-w-[280px] truncate block"
          title={row.note}
        >
          {row.note || '—'}
        </span>
      ),
    },
  ];

  return (
    <AdminLayout onRefresh={fetchLogs} isRefreshing={loading}>
      <div>
        <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
          Call Logs
        </h2>
        <p className="text-xs sm:text-sm text-text-light mt-0.5">
          Audit history of completed employee calls, durations, status updates, and notes.
        </p>
      </div>

      <div className="bg-white rounded-sm border border-border-subtle p-4 shadow-xs flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchLogs()}
              placeholder="Search by lead, phone, employee, or note..."
              className="w-full pl-10 pr-4 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs text-text-dark focus:bg-white focus:outline-none focus:border-brand-primary"
            />
          </div>
          <button
            type="button"
            onClick={fetchLogs}
            className="px-3 py-2 rounded-sm bg-brand-primary text-white text-xs font-medium cursor-pointer"
          >
            Search
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-text-light inline-flex items-center gap-1">
            <History className="w-3.5 h-3.5" />
            {logs.length} logs
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-sm bg-bg-light border border-border-subtle text-xs font-medium text-text-dark focus:outline-none focus:border-brand-primary cursor-pointer"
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

      <DataTable
        data={logs}
        columns={columns}
        getRowId={(r) => r.id}
        searchable={false}
        emptyMessage="No call logs recorded yet"
        emptySubtext="Completed calls logged from My Calls will appear here."
        footerLabel="Ananya Tax Co • Call Logs"
      />
    </AdminLayout>
  );
}
