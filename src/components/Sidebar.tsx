import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Inbox,
  Users,
  Calendar,
  Sliders,
  ArrowUpRight,
  ShieldCheck,
  Contact,
  FileText,
  Briefcase,
  LucideIcon
} from 'lucide-react';

interface NavigationItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

const navigation: NavigationItem[] = [
  { name: 'Overview', href: '/', icon: LayoutDashboard },
  { name: 'Form Submissions', href: '/submissions', icon: Inbox, badge: 'Live' },
  { name: 'Portal Registrations', href: '/registrations', icon: Users },
  { name: 'Clients', href: '/clients', icon: Contact },
  { name: 'User Documents', href: '/documents', icon: FileText, badge: 'Tax Docs' },
  { name: 'Appointment Schedule', href: '/calendar', icon: Calendar },
  // { name: 'API & Webhooks', href: '/settings', icon: Sliders },
];

const websiteManagement: NavigationItem[] = [
  { name: 'Services', href: '/services', icon: Briefcase },
];

export default function Sidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="w-64 bg-white text-text-dark flex flex-col shrink-0 border-r border-border-subtle select-none">
      {/* Brand Header with Logo */}
      <div className="h-20 flex items-center justify-between px-5 border-b border-border-subtle bg-white">
        <Link to="/" className="flex items-center gap-3 group">
          <img
            src="/latest-logo.jpeg"
            alt="NexGen Accounting Group Logo"
            className="h-9 w-auto object-contain rounded-xl shadow-xs border border-amber-200/80 group-hover:scale-105 transition-transform duration-200"
          />
          <div>
            <span className="font-semibold text-base tracking-wide text-brand-accent block font-heading">
              Ananya Taxco
            </span>
            <span className="text-[11px] tracking-widest uppercase font-medium text-brand-primary block -mt-0.5">
              Admin Portal
            </span>
          </div>
        </Link>
      </div>

      {/* Main Nav Links */}
      <div className="flex-1 py-6 px-3 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-medium uppercase tracking-widest text-text-light">
          Management
        </div>

        {navigation.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-md text-[13.5px] font-medium transition-all duration-200 group ${isActive
                ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/25'
                : 'text-text-mid hover:bg-brand-primary/10 hover:text-brand-primary'
                }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-white' : 'text-brand-primary'}`} />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-brand-primary/10 text-brand-primary border border-brand-primary/25'
                  }`}>
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        <div className="pt-6 px-3 pb-2 text-[11px] font-medium uppercase tracking-widest text-text-light">
          Website Management
        </div>

        {websiteManagement.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-md text-[13.5px] font-medium transition-all duration-200 group ${isActive
                ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/25'
                : 'text-text-mid hover:bg-brand-primary/10 hover:text-brand-primary'
                }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-white' : 'text-brand-primary'}`} />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-brand-primary/10 text-brand-primary border border-brand-primary/25'
                  }`}>
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        <div className="pt-6 px-3 pb-2 text-[11px] font-medium uppercase tracking-widest text-text-light">
          External
        </div>

        {/* Live Website Link */}
        <a
          href="https://www.nexgenaccountinggroup.com"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3.5 py-2.5 rounded-md text-[13.5px] font-medium text-text-mid hover:bg-brand-primary/10 hover:text-brand-primary transition-all group"
        >
          <div className="flex items-center gap-3">
            <ArrowUpRight className="w-[18px] h-[18px] shrink-0 text-brand-primary" />
            <span>View Live Website</span>
          </div>
          <span className="text-[11px] text-text-light group-hover:text-brand-primary">Live</span>
        </a>
      </div>
    </aside>
  );
}
