import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileText,
  PhoneCall,
  Calculator,
} from 'lucide-react';
import { AuthService } from '@/services/auth.service';
import { getDefaultAdminRoute } from '@/utils/permissions';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>('admin@taxfiler.com');
  const [password, setPassword] = useState<string>('Admin@12345');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (AuthService.isAuthenticated()) {
      navigate(getDefaultAdminRoute(AuthService.getUser()));
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await AuthService.login(email, password);
      setSuccess(true);
      setTimeout(() => {
        navigate(getDefaultAdminRoute(res.user));
      }, 450);
    } catch (err: any) {
      setError(err.message || 'Failed to authenticate. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail('admin@taxfiler.com');
    setPassword('Admin@12345');
    setError(null);
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row font-sans bg-white overflow-hidden">
      {/* LEFT PANEL (~65-70%): Rich Colorful Brand Showcase */}
      <div className="relative hidden lg:flex lg:w-[66%] xl:w-[68%] flex-col justify-between p-12 xl:p-16 text-white overflow-hidden bg-gradient-to-br from-[#0D2344] via-[#123262] to-[#B45309]">
        {/* Layered Color Glows & Subtle Grid */}
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div className="absolute -top-24 -left-24 w-[480px] h-[480px] rounded-full bg-[#D48316]/35 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[520px] h-[520px] rounded-full bg-[#F5B838]/25 blur-[130px] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full bg-[#1D4A88]/40 blur-[110px] pointer-events-none" />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="bg-white p-2 rounded-xl shadow-lg border border-white/20">
            <img
              src="/latest-logo.jpeg"
              alt="Ananya Tax Co Logo"
              className="h-10 w-auto object-contain rounded-lg"
            />
          </div>
          <div>
            <p className="text-xl font-semibold tracking-tight leading-tight text-white">
              Ananya <span className="text-[#F5B838]">Tax Co</span>
            </p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200/90 font-medium">
              Admin Command Center
            </p>
          </div>
        </div>

        {/* Center Hero Showcase */}
        <div className="relative z-10 max-w-2xl space-y-8 my-auto py-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[#F5B838] text-xs font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>Secure Role-Based Operations Platform</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl xl:text-5xl font-semibold leading-[1.15] tracking-tight text-white">
              Everything you need to manage{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F5B838] via-amber-300 to-white">
                clients, filings &amp; calls
              </span>{' '}
              in one place.
            </h1>
            <p className="text-slate-200 text-base leading-relaxed max-w-xl">
              Streamline tax preparation, document verification, appointment scheduling, and
              team lead distribution from a unified workspace built for Ananya Tax Co.
            </p>
          </div>

          {/* Feature Cards */}
          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#D48316]/30 border border-[#F5B838]/40 flex items-center justify-center text-[#F5B838]">
                <FileText className="w-4 h-4" />
              </div>
              <p className="text-sm font-medium text-white">Client Portal</p>
              <p className="text-xs text-slate-200/80 leading-snug">
                Live submissions, registrations &amp; tax docs
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#D48316]/30 border border-[#F5B838]/40 flex items-center justify-center text-[#F5B838]">
                <Calculator className="w-4 h-4" />
              </div>
              <p className="text-sm font-medium text-white">Tax &amp; E-Filing</p>
              <p className="text-xs text-slate-200/80 leading-snug">
                Phase 1/2 prep, IRS status &amp; approvals
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#D48316]/30 border border-[#F5B838]/40 flex items-center justify-center text-[#F5B838]">
                <PhoneCall className="w-4 h-4" />
              </div>
              <p className="text-sm font-medium text-white">Lead Assigning</p>
              <p className="text-xs text-slate-200/80 leading-snug">
                Split sheets, track queues &amp; call logs
              </p>
            </div>
          </div>
        </div>

        {/* Footer Strip */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-200/80 pt-6 border-t border-white/15">
          <span>© {new Date().getFullYear()} Ananya Tax Co. All rights reserved.</span>
          <span className="text-amber-200 font-medium">Montgomery, AL • IRS Compliant</span>
        </div>
      </div>

      {/* RIGHT PANEL (~32-34%): Clean Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-bg-light">
        <div className="w-full max-w-sm space-y-7">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden flex-col items-center text-center gap-3">
            <div className="bg-white p-2 rounded-xl shadow-sm border border-border-subtle">
              <img
                src="/latest-logo.jpeg"
                alt="Ananya Tax Co Logo"
                className="h-10 w-auto object-contain rounded-lg"
              />
            </div>
            <div>
              <p className="text-lg font-semibold text-brand-accent">Ananya Tax Co</p>
              <p className="text-[11px] uppercase tracking-widest text-brand-primary font-medium">
                Admin Portal
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold text-text-dark tracking-tight">
              Welcome back
            </h2>
            <p className="text-xs text-text-light">
              Sign in with your administrator or staff credentials to continue.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Authentication successful! Redirecting...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-dark block">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-text-light absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@ananyataxco.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-md bg-white border border-border-subtle text-text-dark placeholder-slate-400 text-sm focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-dark block">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-text-light absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-md bg-white border border-border-subtle text-text-dark placeholder-slate-400 text-sm focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-light hover:text-text-dark cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="w-full py-2.5 rounded-md bg-brand-primary hover:bg-brand-secondary text-white font-medium text-sm shadow-md shadow-brand-primary/25 transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Signing In...' : 'Sign In to Dashboard'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="pt-4 border-t border-border-subtle flex items-center justify-between gap-3">
            <div className="text-[11px] text-text-light">
              <p className="font-medium text-text-dark">Demo Credentials</p>
              <p>admin@taxfiler.com</p>
            </div>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-brand-primary/10 text-brand-primary border border-brand-primary/30 text-xs font-medium transition-colors cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Fill Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
