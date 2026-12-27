import React, { useState } from 'react';
import { BarChart3, PieChart } from 'lucide-react';
import { DashboardCallSummary } from '@/services/dashboard.service';

export interface CallingOperationsChartProps {
  callSummary: DashboardCallSummary;
}

export default function CallingOperationsChart({ callSummary }: CallingOperationsChartProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const total = callSummary.totalLeads || 0;
  const uncalledAssigned = Math.max(0, callSummary.assignedLeads - callSummary.calledLeads);
  const called = callSummary.calledLeads || 0;
  const pool = callSummary.remainingPool || 0;
  const interested = callSummary.interestedLeads || 0;

  // Donut segments
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const segments = [
    { key: 'called', label: 'Called', count: called, color: '#D48316' },
    { key: 'uncalled', label: 'Uncalled (Assigned)', count: uncalledAssigned, color: '#123262' },
    { key: 'pool', label: 'Unassigned Pool', count: pool, color: '#CBD5E1' },
  ];

  let runningOffset = 0;
  const donutSlices = segments.map((seg) => {
    const pct = total > 0 ? seg.count / total : 0;
    const dash = pct * circumference;
    const slice = {
      ...seg,
      pctRounded: Math.round(pct * 100),
      dasharray: `${dash} ${circumference}`,
      dashoffset: -runningOffset,
    };
    runningOffset += dash;
    return slice;
  });

  // Funnel bars
  const maxBar = Math.max(total, 1);
  const bars = [
    { key: 'total', label: 'Total Leads', count: total, color: '#123262' },
    { key: 'assigned', label: 'Assigned', count: callSummary.assignedLeads, color: '#1D4A88' },
    { key: 'called', label: 'Called', count: called, color: '#D48316' },
    { key: 'interested', label: 'Interested', count: interested, color: '#059669' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Left: Lead Status Distribution Donut */}
      <div className="bg-white rounded-sm border border-border-subtle shadow-xs p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-text-dark font-heading">
              Lead Distribution
            </h4>
            <p className="text-xs text-text-light">
              Called vs uncalled &amp; pool leads
            </p>
          </div>
          <div className="w-8 h-8 rounded-sm bg-brand-primary/10 text-brand-primary flex items-center justify-center">
            <PieChart className="w-4 h-4" />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
          <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
              <circle
                cx="72"
                cy="72"
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth="16"
              />
              {total > 0 &&
                donutSlices.map((s) =>
                  s.count > 0 ? (
                    <circle
                      key={s.key}
                      cx="72"
                      cy="72"
                      r={radius}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={hoveredKey === s.key ? 19 : 16}
                      strokeDasharray={s.dasharray}
                      strokeDashoffset={s.dashoffset}
                      className="transition-all duration-200 cursor-pointer"
                      onMouseEnter={() => setHoveredKey(s.key)}
                      onMouseLeave={() => setHoveredKey(null)}
                    />
                  ) : null
                )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-semibold text-text-dark tabular-nums font-heading">
                {total}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-text-light font-medium">
                Leads
              </span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2.5 text-xs">
            {donutSlices.map((s) => (
              <div
                key={s.key}
                onMouseEnter={() => setHoveredKey(s.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-sm transition-colors cursor-default ${
                  hoveredKey === s.key ? 'bg-bg-light' : ''
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="text-text-mid font-medium truncate">{s.label}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="font-semibold text-text-dark">{s.count}</span>
                  <span className="text-[11px] text-text-light w-9 text-right">
                    {s.pctRounded}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Calling Funnel Bar Chart */}
      <div className="bg-white rounded-sm border border-border-subtle shadow-xs p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-text-dark font-heading">
              Calling Funnel
            </h4>
            <p className="text-xs text-text-light">
              Conversion across {callSummary.totalSheets} sheet{callSummary.totalSheets === 1 ? '' : 's'}
            </p>
          </div>
          <div className="w-8 h-8 rounded-sm bg-brand-accent/10 text-brand-accent flex items-center justify-center">
            <BarChart3 className="w-4 h-4" />
          </div>
        </div>

        <div className="space-y-3.5 py-2 text-xs">
          {bars.map((b) => {
            const widthPct = total > 0 ? Math.max(b.count > 0 ? 4 : 0, Math.round((b.count / maxBar) * 100)) : 0;
            const sharePct = total > 0 ? Math.round((b.count / total) * 100) : 0;
            return (
              <div key={b.key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-text-dark">{b.label}</span>
                  <span className="tabular-nums text-text-mid">
                    <strong className="text-text-dark font-semibold">{b.count}</strong>{' '}
                    <span className="text-[11px] text-text-light">({sharePct}%)</span>
                  </span>
                </div>
                <div className="h-3 rounded-sm bg-bg-subtle overflow-hidden">
                  <div
                    className="h-full rounded-sm transition-all duration-300"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: b.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
