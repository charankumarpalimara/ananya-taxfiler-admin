import React from 'react';
import { LucideIcon } from 'lucide-react';

export type StatTone = 'navy' | 'primary' | 'amber' | 'emerald' | 'rose' | 'slate';

const TONE_STYLES: Record<
  StatTone,
  {
    accentBar: string;
    iconBox: string;
    value: string;
  }
> = {
  navy: {
    accentBar: 'bg-brand-accent',
    iconBox: 'bg-brand-accent/10 text-brand-accent border border-brand-accent/15',
    value: 'text-text-dark',
  },
  primary: {
    accentBar: 'bg-brand-primary',
    iconBox: 'bg-brand-primary/10 text-brand-primary border border-brand-primary/20',
    value: 'text-brand-primary',
  },
  amber: {
    accentBar: 'bg-amber-500',
    iconBox: 'bg-amber-50 text-amber-600 border border-amber-200',
    value: 'text-amber-600',
  },
  emerald: {
    accentBar: 'bg-emerald-600',
    iconBox: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
    value: 'text-emerald-600',
  },
  rose: {
    accentBar: 'bg-rose-600',
    iconBox: 'bg-rose-50 text-rose-600 border border-rose-200',
    value: 'text-rose-600',
  },
  slate: {
    accentBar: 'bg-slate-400',
    iconBox: 'bg-slate-100 text-slate-600 border border-slate-200',
    value: 'text-text-dark',
  },
};

export interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: StatTone;
  subtext?: string;
  onClick?: () => void;
  active?: boolean;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'navy',
  subtext,
  onClick,
  active = false,
}: StatCardProps) {
  const styles = TONE_STYLES[tone];
  const displayValue =
    typeof value === 'number' ? value.toLocaleString() : value;

  return (
    <div
      onClick={onClick}
      className={`relative bg-white rounded-sm border overflow-hidden p-5 shadow-xs hover:shadow-md transition-all duration-200 flex items-center justify-between gap-4 ${
        active
          ? 'border-brand-primary ring-2 ring-brand-primary/15'
          : 'border-border-subtle hover:border-brand-primary/40'
      } ${onClick ? 'cursor-pointer' : ''}`}
    >
      <span
        className={`absolute left-0 top-0 bottom-0 w-1 ${styles.accentBar}`}
        aria-hidden="true"
      />

      <div className="min-w-0 pl-1.5">
        <p className="text-xs font-medium uppercase tracking-wider text-text-light truncate">
          {label}
        </p>
        <p
          className={`text-2xl lg:text-3xl font-semibold mt-1.5 tracking-tight tabular-nums font-heading ${styles.value}`}
        >
          {displayValue}
        </p>
        {subtext && (
          <p className="text-[11px] text-text-light mt-1 truncate">{subtext}</p>
        )}
      </div>

      <div
        className={`w-11 h-11 rounded-sm flex items-center justify-center shrink-0 ${styles.iconBox}`}
      >
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}

export interface StatsGridProps {
  children: React.ReactNode;
  className?: string;
}

export function StatsGrid({ children, className = '' }: StatsGridProps) {
  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 w-full ${className}`}
    >
      {children}
    </div>
  );
}

export default StatCard;
