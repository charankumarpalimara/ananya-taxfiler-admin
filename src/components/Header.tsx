
import React, { useState, useEffect, useRef } from 'react';
import { LogOut, User as UserIcon, ChevronDown, ShieldCheck, Mail, ArrowLeft } from 'lucide-react';
import { AuthService, AdminUser } from '@/services/auth.service';

export interface HeaderProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function Header({
  onRefresh,
  isRefreshing = false,
}: HeaderProps) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [profileOpen, setProfileOpen] = useState<boolean>(false);
  const [profileTab, setProfileTab] = useState<'menu' | 'profile'>('menu');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUser(AuthService.getUser());
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
        setProfileTab('menu');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const handleLogout = () => {
    AuthService.logout();
  };

  return (
    <header className="h-16 bg-white border-b border-border-subtle px-6 flex items-center justify-between sticky top-0 z-20 shadow-xs">
      <div className="flex flex-col">
        <span className="text-sm font-medium text-text-dark leading-tight">
          {formattedDate}
        </span>
        <span className="text-xs text-text-light tabular-nums leading-tight mt-0.5">
          {formattedTime}
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* Staff Profile Dropdown */}
        <div className="relative pl-2 border-l border-border-subtle" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setProfileTab('menu');
            }}
            className="flex items-center gap-2.5 px-2 py-1.5 rounded-sm hover:bg-bg-light transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-sm bg-brand-primary text-white flex items-center justify-center font-medium text-xs shadow-xs">
              {user?.name?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="hidden lg:block text-left leading-tight">
              <p className="text-xs font-medium text-text-dark">{user?.name || 'Administrator'}</p>
              <p className="text-[11px] text-text-light">{user?.email || 'admin@taxfiler.com'}</p>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-text-light transition-transform duration-200 ${
                profileOpen ? 'rotate-180 text-brand-primary' : ''
              }`}
            />
          </button>

          {/* Smart Profile Popover Modal */}
          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-sm border border-border-subtle shadow-xl z-30 overflow-hidden animate-in fade-in duration-150">
              {profileTab === 'menu' ? (
                <>
                  <div className="px-4 py-3 bg-bg-light border-b border-border-subtle flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-sm bg-brand-primary text-white flex items-center justify-center font-medium text-sm shrink-0">
                      {user?.name?.[0]?.toUpperCase() || 'A'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-text-dark truncate">
                        {user?.name || 'Administrator'}
                      </p>
                      <p className="text-[11px] text-text-mid truncate">
                        {user?.email || 'admin@taxfiler.com'}
                      </p>
                    </div>
                  </div>

                  <div className="p-1.5 space-y-1">
                    <button
                      type="button"
                      onClick={() => setProfileTab('profile')}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-sm text-xs font-medium text-text-dark hover:bg-bg-light hover:text-brand-primary transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <UserIcon className="w-3.5 h-3.5 text-brand-primary" />
                        Profile
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-sm bg-brand-primary/10 text-brand-primary">
                        {user?.role || 'Admin'}
                      </span>
                    </button>

                    <div className="border-t border-border-subtle my-1" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-sm text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Logout
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between pb-2.5 border-b border-border-subtle">
                    <button
                      type="button"
                      onClick={() => setProfileTab('menu')}
                      className="flex items-center gap-1 text-text-mid hover:text-brand-primary font-medium cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Back
                    </button>
                    <span className="text-[11px] font-medium text-text-light">Admin Profile</span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <UserIcon className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-text-light uppercase tracking-wider">Name</p>
                        <p className="font-medium text-text-dark truncate">{user?.name || 'Administrator'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Mail className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-text-light uppercase tracking-wider">Email</p>
                        <p className="font-medium text-text-dark truncate">{user?.email || 'admin@taxfiler.com'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-brand-accent shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-text-light uppercase tracking-wider">Role</p>
                        <p className="font-medium text-text-dark truncate">{user?.role || 'Super Admin'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-border-subtle">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-xs font-medium transition-all cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
