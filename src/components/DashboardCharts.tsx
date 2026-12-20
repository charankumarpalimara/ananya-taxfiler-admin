import React, { useMemo, useState } from 'react';
import { BarChart3, TrendingUp, PieChart } from 'lucide-react';
import { Submission, Registration, UserDocument } from '@/types';

export interface DashboardChartsProps {
  submissions?: Submission[];
  registrations?: Registration[];
  documents?: UserDocument[];
}

export default function DashboardCharts({
  submissions = [],
  registrations = [],
  documents = [],
}: DashboardChartsProps) {
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);
  const [hoveredService, setHoveredService] = useState<string | null>(null);
  const [hoveredDoc, setHoveredDoc] = useState<string | null>(null);

  const subsList = Array.isArray(submissions) ? submissions : [];
  const regsList = Array.isArray(registrations) ? registrations : [];
  const docsList = Array.isArray(documents) ? documents : [];

  // 1. Bar Chart Data: Submissions by Status
  const statusBarData = useMemo(() => {
    const statuses = [
      { key: 'New', label: 'New', color: '#D48316' },
      { key: 'In Progress', label: 'In Progress', color: '#123262' },
      { key: 'Contacted', label: 'Contacted', color: '#1D4A88' },
      { key: 'Completed', label: 'Completed', color: '#F5B838' },
      { key: 'Archived', label: 'Archived', color: '#64748B' },
    ];

    const total = subsList.length;
    const counts = statuses.map((s) => {
      const count = subsList.filter(
        (item) => (item.status || '').toLowerCase() === s.key.toLowerCase()
      ).length;
      return {
        ...s,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    });

    const max = Math.max(1, ...counts.map((c) => c.count));
    return { items: counts, max };
  }, [subsList]);

  // 2. Trend Chart Data: Last 6 Months Activity (Submissions + Registrations)
  const trendData = useMemo(() => {
    const now = new Date();
    const months: { label: string; year: number; month: number; subs: number; regs: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleDateString('en-US', { month: 'short' }),
        year: d.getFullYear(),
        month: d.getMonth(),
        subs: 0,
        regs: 0,
      });
    }

    subsList.forEach((s) => {
      if (!s.createdAt) return;
      const d = new Date(s.createdAt);
      if (isNaN(d.getTime())) return;
      const match = months.find((m) => m.year === d.getFullYear() && m.month === d.getMonth());
      if (match) match.subs += 1;
    });

    regsList.forEach((r) => {
      if (!r.createdAt) return;
      const d = new Date(r.createdAt);
      if (isNaN(d.getTime())) return;
      const match = months.find((m) => m.year === d.getFullYear() && m.month === d.getMonth());
      if (match) match.regs += 1;
    });

    const maxVal = Math.max(1, ...months.flatMap((m) => [m.subs, m.regs]));
    return { months, maxVal };
  }, [subsList, regsList]);

  // 3. Service Breakdown Horizontal Bar Data
  const serviceBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    let totalMentions = 0;
    subsList.forEach((s) => {
      (s.services || []).forEach((srv) => {
        if (!srv) return;
        map.set(srv, (map.get(srv) || 0) + 1);
        totalMentions += 1;
      });
    });

    const entries = Array.from(map.entries())
      .map(([name, count]) => ({
        name,
        count,
        pct: totalMentions > 0 ? Math.round((count / totalMentions) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const max = Math.max(1, ...entries.map((e) => e.count));
    return { entries, max };
  }, [subsList]);

  // 4. Document Status Donut Data
  const docDonutData = useMemo(() => {
    const approved = docsList.filter((d) => d.status === 'Approved').length;
    const pending = docsList.filter((d) => !d.status || d.status === 'Pending Review').length;
    const rejected = docsList.filter((d) => d.status === 'Rejected').length;
    const total = approved + pending + rejected;

    const segments = [
      { label: 'Approved', count: approved, color: '#D48316' },
      { label: 'Pending Review', count: pending, color: '#123262' },
      { label: 'Rejected', count: rejected, color: '#E11D48' },
    ];

    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const arcs = segments.map((seg) => {
      const pct = total > 0 ? seg.count / total : 0;
      const length = pct * circumference;
      const arc = {
        ...seg,
        pct: Math.round(pct * 100),
        dasharray: `${length} ${circumference - length}`,
        dashoffset: -offset,
      };
      offset += length;
      return arc;
    });

    return { total, arcs, radius };
  }, [docsList]);

  const activeDocSegment = docDonutData.arcs.find((a) => a.label === hoveredDoc) || null;

  // SVG Line/Area Chart coordinates
  const svgW = 460;
  const svgH = 176;
  const padX = 28;
  const padY = 24;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;

  const getPoint = (index: number, value: number, maxVal: number) => {
    const x = padX + (index / Math.max(1, trendData.months.length - 1)) * plotW;
    const y = padY + plotH - (value / maxVal) * plotH;
    return { x, y };
  };

  const subsPoints = trendData.months.map((m, i) => getPoint(i, m.subs, trendData.maxVal));
  const regsPoints = trendData.months.map((m, i) => getPoint(i, m.regs, trendData.maxVal));

  const toPolyline = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const toArea = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return '';
    const line = pts.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const first = pts[0];
    const last = pts[pts.length - 1];
    return `M ${first.x.toFixed(1)} ${padY + plotH} ${line} L ${last.x.toFixed(1)} ${padY + plotH} Z`;
  };

  const sliceWidth = plotW / Math.max(1, trendData.months.length - 1);

  return (
    <div className="space-y-5">
      {/* Row 1: Submissions Status Bar Chart + 6-Month Activity Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Bar Chart: Submissions by Status */}
        <div className="bg-white rounded-sm border border-border-subtle shadow-sm hover:shadow-md transition-all duration-200 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-brand-primary/10 text-brand-primary flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-text-dark font-heading">Inquiries by Status</h3>
                <p className="text-[11px] text-text-light">Distribution across pipeline stages</p>
              </div>
            </div>
            <span className="text-xs font-medium text-text-mid">{subsList.length} total</span>
          </div>

          <div className="relative h-52 flex items-end justify-between gap-3 pt-8 pb-2 px-2 border-b border-border-subtle">
            {/* Horizontal grid lines */}
            <div className="absolute inset-x-0 top-8 bottom-2 flex flex-col justify-between pointer-events-none">
              {[0, 1, 2, 3].map((line) => (
                <div key={line} className="border-t border-dashed border-slate-100 w-full" />
              ))}
            </div>

            {statusBarData.items.map((item) => {
              const heightPct = Math.round((item.count / statusBarData.max) * 100);
              const isHovered = hoveredBar === item.key;
              const isDimmed = hoveredBar !== null && !isHovered;
              return (
                <div
                  key={item.key}
                  onMouseEnter={() => setHoveredBar(item.key)}
                  onMouseLeave={() => setHoveredBar(null)}
                  className={`relative z-10 flex-1 flex flex-col items-center justify-end h-full cursor-pointer transition-opacity duration-200 ${
                    isDimmed ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  {/* Hover Tooltip */}
                  {isHovered && (
                    <div className="absolute -top-1 px-2 py-0.5 rounded-sm bg-text-dark text-white text-[10px] whitespace-nowrap shadow-sm pointer-events-none z-20">
                      {item.count} ({item.pct}%)
                    </div>
                  )}

                  <span
                    className={`text-[11px] font-medium mb-1.5 transition-colors ${
                      isHovered ? 'text-text-dark' : 'text-text-mid'
                    }`}
                  >
                    {item.count}
                  </span>
                  <div className="w-full max-w-[44px] h-32 flex items-end justify-center">
                    <div
                      style={{
                        height: `${Math.max(item.count > 0 ? 10 : 4, heightPct)}%`,
                        backgroundColor: item.color,
                      }}
                      className={`w-full rounded-t-sm origin-bottom transition-all duration-200 ${
                        isHovered ? 'scale-y-105 shadow-md brightness-105' : ''
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2.5 px-2">
            {statusBarData.items.map((item) => (
              <div key={item.key} className="flex-1 text-center">
                <span
                  className={`text-[11px] truncate block transition-colors ${
                    hoveredBar === item.key ? 'text-text-dark font-medium' : 'text-text-light'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Area / Line Chart: 6-Month Activity Trend */}
        <div className="bg-white rounded-sm border border-border-subtle shadow-sm hover:shadow-md transition-all duration-200 p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-brand-accent/10 text-brand-accent flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-text-dark font-heading">6-Month Activity Trend</h3>
                <p className="text-[11px] text-text-light">Monthly inquiries vs. portal signups</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-text-mid">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-brand-primary inline-block" />
                Inquiries
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-brand-accent inline-block" />
                Signups
              </span>
            </div>
          </div>

          <div className="w-full overflow-hidden">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-52 overflow-visible">
              <defs>
                <linearGradient id="subsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D48316" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#D48316" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="regsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#123262" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#123262" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 0.33, 0.66, 1].map((ratio, idx) => {
                const y = padY + plotH * ratio;
                return (
                  <line
                    key={idx}
                    x1={padX}
                    y1={y}
                    x2={svgW - padX}
                    y2={y}
                    stroke="#F1F5F9"
                    strokeDasharray="3 3"
                  />
                );
              })}

              {/* Areas & Lines */}
              <path d={toArea(regsPoints)} fill="url(#regsAreaGrad)" />
              <path d={toArea(subsPoints)} fill="url(#subsAreaGrad)" />
              <polyline
                fill="none"
                stroke="#123262"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={toPolyline(regsPoints)}
              />
              <polyline
                fill="none"
                stroke="#D48316"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={toPolyline(subsPoints)}
              />

              {/* Interactive columns & points */}
              {trendData.months.map((m, i) => {
                const sp = subsPoints[i];
                const rp = regsPoints[i];
                const isActive = hoveredPoint === i;
                return (
                  <g
                    key={m.label + i}
                    onMouseEnter={() => setHoveredPoint(i)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    className="cursor-pointer"
                  >
                    {/* Wide invisible hover hit area */}
                    <rect
                      x={sp.x - sliceWidth / 2}
                      y={0}
                      width={sliceWidth}
                      height={svgH}
                      fill="transparent"
                    />
                    <line
                      x1={sp.x}
                      y1={padY}
                      x2={sp.x}
                      y2={padY + plotH}
                      stroke={isActive ? '#CBD5E1' : 'transparent'}
                      strokeDasharray="3 3"
                      strokeWidth="1.2"
                    />
                    {isActive && (
                      <>
                        <circle cx={sp.x} cy={sp.y} r={9} fill="#D48316" fillOpacity="0.18" />
                        <circle cx={rp.x} cy={rp.y} r={9} fill="#123262" fillOpacity="0.18" />
                      </>
                    )}
                    <circle
                      cx={rp.x}
                      cy={rp.y}
                      r={isActive ? 5 : 3.5}
                      fill="#123262"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                      className="transition-all duration-150"
                    />
                    <circle
                      cx={sp.x}
                      cy={sp.y}
                      r={isActive ? 5 : 3.5}
                      fill="#D48316"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                      className="transition-all duration-150"
                    />
                    {isActive && (
                      <g transform={`translate(${Math.min(Math.max(sp.x - 54, 4), svgW - 114)}, 0)`}>
                        <rect width="110" height="22" rx="3" fill="#1E293B" />
                        <text
                          x="55"
                          y="14"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="10"
                        >
                          {m.label}: {m.subs} inq • {m.regs} reg
                        </text>
                      </g>
                    )}
                    <text
                      x={sp.x}
                      y={svgH - 2}
                      textAnchor="middle"
                      fill={isActive ? '#1E293B' : '#64748B'}
                      fontWeight={isActive ? '500' : '400'}
                      fontSize="11"
                    >
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Row 2: Top Requested Services Bar Chart + Document Review Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Horizontal Bar Chart: Top Requested Services */}
        <div className="bg-white rounded-sm border border-border-subtle shadow-sm hover:shadow-md transition-all duration-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-brand-primary/10 text-brand-primary flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-text-dark font-heading">Top Requested Services</h3>
                <p className="text-[11px] text-text-light">Most selected services across inquiries</p>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {serviceBreakdown.entries.length > 0 ? (
              serviceBreakdown.entries.map((srv, idx) => {
                const widthPct = Math.round((srv.count / serviceBreakdown.max) * 100);
                const isHovered = hoveredService === srv.name;
                const isDimmed = hoveredService !== null && !isHovered;
                return (
                  <div
                    key={srv.name}
                    onMouseEnter={() => setHoveredService(srv.name)}
                    onMouseLeave={() => setHoveredService(null)}
                    className={`p-2 -mx-2 rounded-sm transition-all duration-200 cursor-pointer space-y-1.5 ${
                      isHovered ? 'bg-bg-light' : ''
                    } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-dark font-medium truncate pr-2">{srv.name}</span>
                      <span className="text-text-mid tabular-nums shrink-0">
                        {srv.count} <span className="text-text-light">({srv.pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-bg-subtle rounded-sm overflow-hidden">
                      <div
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: idx % 2 === 0 ? '#D48316' : '#123262',
                        }}
                        className={`h-full rounded-sm transition-all duration-300 ${
                          isHovered ? 'brightness-110' : ''
                        }`}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-text-light py-6 text-center">No service data available yet.</p>
            )}
          </div>
        </div>

        {/* Donut Chart: Document Review Breakdown */}
        <div className="bg-white rounded-sm border border-border-subtle shadow-sm hover:shadow-md transition-all duration-200 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-brand-accent/10 text-brand-accent flex items-center justify-center">
                <PieChart className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-text-dark font-heading">Document Review Status</h3>
                <p className="text-[11px] text-text-light">Uploaded client tax documents</p>
              </div>
            </div>
            <span className="text-xs font-medium text-text-mid">{docDonutData.total} files</span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-2">
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                <circle
                  cx="55"
                  cy="55"
                  r={docDonutData.radius}
                  fill="none"
                  stroke="#F7F4EB"
                  strokeWidth="12"
                />
                {docDonutData.total > 0 &&
                  docDonutData.arcs.map((arc) => {
                    const isHovered = hoveredDoc === arc.label;
                    const isDimmed = hoveredDoc !== null && !isHovered;
                    return (
                      <circle
                        key={arc.label}
                        cx="55"
                        cy="55"
                        r={docDonutData.radius}
                        fill="none"
                        stroke={arc.color}
                        strokeWidth={isHovered ? 15 : 12}
                        strokeDasharray={arc.dasharray}
                        strokeDashoffset={arc.dashoffset}
                        onMouseEnter={() => setHoveredDoc(arc.label)}
                        onMouseLeave={() => setHoveredDoc(null)}
                        className={`cursor-pointer transition-all duration-200 ${
                          isDimmed ? 'opacity-35' : 'opacity-100'
                        }`}
                      />
                    );
                  })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
                <span className="text-xl font-medium text-text-dark tabular-nums leading-none">
                  {activeDocSegment ? activeDocSegment.count : docDonutData.total}
                </span>
                <span className="text-[10px] text-text-light mt-1 truncate max-w-[76px]">
                  {activeDocSegment ? `${activeDocSegment.pct}%` : 'Documents'}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full max-w-xs space-y-2">
              {docDonutData.arcs.map((arc) => {
                const isHovered = hoveredDoc === arc.label;
                const isDimmed = hoveredDoc !== null && !isHovered;
                return (
                  <div
                    key={arc.label}
                    onMouseEnter={() => setHoveredDoc(arc.label)}
                    onMouseLeave={() => setHoveredDoc(null)}
                    className={`flex items-center justify-between text-xs py-2 px-3 rounded-sm border cursor-pointer transition-all duration-200 ${
                      isHovered
                        ? 'bg-white border-brand-primary/40 shadow-xs'
                        : 'bg-bg-light border-border-subtle'
                    } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        style={{ backgroundColor: arc.color }}
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                      />
                      <span className="text-text-dark font-medium">{arc.label}</span>
                    </div>
                    <span className="text-text-mid tabular-nums">
                      {arc.count} ({arc.pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
