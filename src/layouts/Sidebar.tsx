import React, { useRef, useLayoutEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Inbox,
  Users,
  Calendar,
  ArrowUpRight,
  Contact,
  FileText,
  Briefcase,
  Calculator,
  Send,
  Gift,
  Shield,
  UserCog,
  FileSpreadsheet,
  Split,
  PhoneCall,
  History,
  Tag,
  LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { PERMISSIONS } from '@/utils/permissions';

interface NavigationItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  permission?: string;
}

const navigation: NavigationItem[] = [
  { name: 'Overview', href: '/', icon: LayoutDashboard, permission: PERMISSIONS.VIEW_DASHBOARD },
  { name: 'Form Submissions', href: '/submissions', icon: Inbox, badge: 'Live', permission: PERMISSIONS.VIEW_SUBMISSIONS },
  { name: 'Portal Registrations', href: '/registrations', icon: Users, permission: PERMISSIONS.VIEW_REGISTRATIONS },
  { name: 'Clients', href: '/clients', icon: Contact, permission: PERMISSIONS.VIEW_CLIENTS },
  { name: 'User Documents', href: '/documents', icon: FileText, badge: 'Tax Docs', permission: PERMISSIONS.VIEW_DOCUMENTS },
  { name: 'Appointment Schedule', href: '/calendar', icon: Calendar, permission: PERMISSIONS.VIEW_CALENDAR },
];

const taxWorkflow: NavigationItem[] = [
  { name: 'Tax Preparation', href: '/tax-preparation', icon: Calculator, permission: PERMISSIONS.VIEW_TAX_PREP },
  { name: 'Tax Filing', href: '/filing', icon: Send, permission: PERMISSIONS.VIEW_FILING },
  { name: 'Referrals', href: '/referrals', icon: Gift, permission: PERMISSIONS.VIEW_REFERRALS },
];

const callAssignNav: NavigationItem[] = [
  { name: 'Lead Sheets', href: '/call-assign/sheets', icon: FileSpreadsheet, permission: PERMISSIONS.VIEW_TELECRM_ASSIGN },
  { name: 'Give Data / Assign', href: '/call-assign/give-data', icon: Split, permission: PERMISSIONS.VIEW_TELECRM_ASSIGN },
  { name: 'Employee Data', href: '/call-assign/assignments', icon: Users, permission: PERMISSIONS.VIEW_TELECRM_ASSIGN },
  { name: 'My Calls', href: '/call-assign/my-calls', icon: PhoneCall, permission: PERMISSIONS.VIEW_TELECRM_MY_CALLS },
  { name: 'Call Logs', href: '/call-assign/logs', icon: History, permission: PERMISSIONS.VIEW_TELECRM_ASSIGN },
  { name: 'Call Statuses', href: '/call-assign/statuses', icon: Tag, permission: PERMISSIONS.VIEW_TELECRM_ASSIGN },
];

const websiteManagement: NavigationItem[] = [
  { name: 'Services', href: '/services', icon: Briefcase, permission: PERMISSIONS.VIEW_SERVICES },
];

const adminManagement: NavigationItem[] = [
  { name: 'Staff Management', href: '/settings/team', icon: UserCog, permission: PERMISSIONS.VIEW_STAFF_MANAGEMENT },
  { name: 'Roles & Permissions', href: '/settings/roles', icon: Shield, permission: PERMISSIONS.VIEW_ROLES_PERMISSIONS },
];

// Persist sidebar scroll position across route remounts
let savedSidebarScrollTop = 0;

export default function Sidebar() {
  const { pathname } = useLocation();
  const { checkPermission } = useAuth();
  const navScrollRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = navScrollRef.current;
    if (el) {
      el.scrollTop = savedSidebarScrollTop;
    }
  }, [pathname]);

  const handleNavScroll = (e: React.UIEvent<HTMLDivElement>) => {
    savedSidebarScrollTop = e.currentTarget.scrollTop;
  };

  const visibleNav = navigation.filter((item) => checkPermission(item.permission));
  const visibleWorkflow = taxWorkflow.filter((item) => checkPermission(item.permission));
  const visibleCalls = callAssignNav.filter((item) => checkPermission(item.permission));
  const visibleWebsite = websiteManagement.filter((item) => checkPermission(item.permission));
  const visibleAdmin = adminManagement.filter((item) => checkPermission(item.permission));

  const isNavActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className="w-64 bg-white text-text-dark flex flex-col shrink-0 border-r border-border-subtle select-none">
      {/* Brand Header with Logo */}
      <div className="h-20 flex items-center justify-between px-5 border-b border-border-subtle bg-white">
        <Link to="/" className="flex items-center gap-3 group">
          <img
            src="/latest-logo.jpeg"
            alt="Ananya Tax Co Logo"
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
      <div
        ref={navScrollRef}
        onScroll={handleNavScroll}
        className="flex-1 py-6 px-3 space-y-1.5 overflow-y-auto"
      >
        <div className="px-3 pb-2 text-[11px] font-medium uppercase tracking-widest text-text-light">
          Management
        </div>

        {visibleNav.map((item) => {
          const isActive = isNavActive(item.href);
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

        {visibleWorkflow.length > 0 && (
          <>
            <div className="pt-5 px-3 pb-2 text-[11px] font-medium uppercase tracking-widest text-text-light">
              Tax Workflow
            </div>
            {visibleWorkflow.map((item) => {
              const isActive = isNavActive(item.href);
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
                </Link>
              );
            })}
          </>
        )}

        {visibleCalls.length > 0 && (
          <>
            <div className="pt-5 px-3 pb-2 text-[11px] font-medium uppercase tracking-widest text-text-light">
              Calls &amp; Lead Assigning
            </div>
            {visibleCalls.map((item) => {
              const isActive = isNavActive(item.href);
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
                </Link>
              );
            })}
          </>
        )}

        {visibleWebsite.length > 0 && (
          <>
            <div className="pt-5 px-3 pb-2 text-[11px] font-medium uppercase tracking-widest text-text-light">
              Website Management
            </div>
            {visibleWebsite.map((item) => {
              const isActive = isNavActive(item.href);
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
                </Link>
              );
            })}
          </>
        )}

        {visibleAdmin.length > 0 && (
          <>
            <div className="pt-5 px-3 pb-2 text-[11px] font-medium uppercase tracking-widest text-text-light">
              Administration
            </div>
            {visibleAdmin.map((item) => {
              const isActive = isNavActive(item.href);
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
                </Link>
              );
            })}
          </>
        )}

        <div className="pt-6 px-3 pb-2 text-[11px] font-medium uppercase tracking-widest text-text-light">
          External
        </div>

        {/* Live Website Link */}
        <a
          href="https://www.ananyataxco.com"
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
