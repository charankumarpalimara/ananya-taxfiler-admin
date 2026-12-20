import React from 'react';
import { Inbox, Users, CalendarCheck, Clock, LucideIcon } from 'lucide-react';
import { Submission, Registration } from '@/types';

export interface KPICardsProps {
  submissions?: Submission[];
  registrations?: Registration[];
}

interface KPICardItem {
  label: string;
  value: number;
  icon: LucideIcon;
  iconBg: string;
}

export default function KPICards({
  submissions = [],
  registrations = [],
}: KPICardsProps) {
  const subsList = Array.isArray(submissions) ? submissions : [];
  const regsList = Array.isArray(registrations) ? registrations : [];

  const totalSubmissions = subsList.length;
  const newSubmissions = subsList.filter(
    (s) => s.status?.toLowerCase() === 'new'
  ).length;
  const totalRegistrations = regsList.length;
  const scheduledCount = subsList.filter(
    (s) => s.scheduledDate && s.scheduledDate !== 'Not Scheduled'
  ).length;

  const cards: KPICardItem[] = [
    {
      label: 'Total Form Inquiries',
      value: totalSubmissions,
      icon: Inbox,
      iconBg: 'bg-brand-primary/10 text-brand-primary',
    },
    {
      label: 'CPA Consultations',
      value: scheduledCount,
      icon: CalendarCheck,
      iconBg: 'bg-brand-accent/10 text-brand-accent',
    },
    {
      label: 'Portal Registrations',
      value: totalRegistrations,
      icon: Users,
      iconBg: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Action Required',
      value: newSubmissions,
      icon: Clock,
      iconBg: newSubmissions > 0 ? 'bg-amber-50 text-amber-700' : 'bg-bg-subtle text-text-mid',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5 w-full">
      {cards.map((card, i) => {
        const Icon = card.icon;
        return (
          <div
            key={i}
            className="bg-white rounded-sm border border-border-subtle shadow-xs hover:shadow-sm transition-all duration-200 p-5 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-text-mid truncate">
                {card.label}
              </p>
              <h3 className="text-2xl lg:text-3xl font-medium text-text-dark mt-1.5 tracking-tight tabular-nums font-heading">
                {card.value}
              </h3>
            </div>
            <div className={`w-11 h-11 rounded-sm flex items-center justify-center shrink-0 ${card.iconBg}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
