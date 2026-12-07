import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../lib/rbac';
import { RoleName } from '../types';

const DEMO_ACCOUNTS: { role: RoleName; email: string }[] = [
  { role: 'Super Admin', email: 'arjun@vnd.io' },
  { role: 'Admin', email: 'priya@vnd.io' },
  { role: 'Project Manager', email: 'vikram@vnd.io' },
  { role: 'Team Leader', email: 'sneha@vnd.io' },
  { role: 'Developer', email: 'rahul@vnd.io' },
  { role: 'QA Tester', email: 'divya@vnd.io' },
];

export default function LoginPage() {
  const { signIn, isDemoMode } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@vnd.io');
  const [password, setPassword] = useState('vnd2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    const { error: authError } = await signIn(email, password);
    setSubmitting(false);

    if (authError) {
      setError(authError);
      return;
    }

    const matched = DEMO_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase()
    );
    navigate(getDefaultRouteForRole(matched?.role || 'Super Admin'), { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#090B10] text-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <img src="/favicon.ico" alt="VND" className="w-12 h-12 object-contain mx-auto mb-2" />
          <h1 className="text-2xl font-bold tracking-tight">VND</h1>
          <p className="text-sm text-[#94A3B8]">
            Manage Projects. Empower People. Track Progress.
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="mb-6">
            <h2 className="text-lg font-semibold">Sign in to your account</h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              Employee accounts are provisioned by your system administrator.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444] text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@vnd.io"
                  className="w-full bg-[#090B10] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F8FAFC] placeholder-[#94A3B8]/50 focus:outline-none focus:border-[#2563EB] transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[#94A3B8]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-[#2563EB] hover:text-blue-400 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#090B10] border border-white/10 rounded-xl pl-10 pr-10 py-2.5 text-sm text-[#F8FAFC] placeholder-[#94A3B8]/50 focus:outline-none focus:border-[#2563EB] transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F8FAFC]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#2563EB] hover:bg-blue-600 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {isDemoMode && (
            <div className="mt-6 pt-5 border-t border-white/10">
              <div className="flex items-center gap-1.5 text-xs text-[#94A3B8] mb-2.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
                <span>Demo Mode: Quick-select a role to test RBAC</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => setEmail(acc.email)}
                    className={`text-left px-2.5 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                      email === acc.email
                        ? 'bg-[#2563EB]/15 border-[#2563EB]/50 text-[#F8FAFC]'
                        : 'bg-[#090B10]/60 border-white/5 text-[#94A3B8] hover:border-white/20 hover:text-[#F8FAFC]'
                    }`}
                  >
                    <div className="font-medium truncate">{acc.role}</div>
                    <div className="text-[10px] opacity-75 truncate">{acc.email}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
