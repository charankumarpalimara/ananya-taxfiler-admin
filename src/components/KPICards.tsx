import React from 'react';
import { Inbox, Users, CalendarCheck, Clock } from 'lucide-react';
import { Submission, Registration } from '@/types';
import { StatCard, StatsGrid } from './StatCard';

export interface KPICardsProps {
  submissions?: Submission[];
  registrations?: Registration[];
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

  return (
    <StatsGrid>
      <StatCard
        label="Total Form Inquiries"
        value={totalSubmissions}
        icon={Inbox}
        tone="primary"
      />
      <StatCard
        label="CPA Consultations"
        value={scheduledCount}
        icon={CalendarCheck}
        tone="navy"
      />
      <StatCard
        label="Portal Registrations"
        value={totalRegistrations}
        icon={Users}
        tone="emerald"
      />
      <StatCard
        label="Action Required"
        value={newSubmissions}
        icon={Clock}
        tone={newSubmissions > 0 ? 'amber' : 'slate'}
      />
    </StatsGrid>
  );
}
