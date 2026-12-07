import React, { useState } from 'react';
import { Save, CheckCircle2, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, isApiConfigured } from '../lib/api';
import { canAccessAdmin } from '../lib/rbac';

export default function SettingsPage() {
  const { user } = useAuth();
  const canEditCompany = user ? canAccessAdmin(user.role) : false;
  const [companyName, setCompanyName] = useState('VND');
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [inAppNotifs, setInAppNotifs] = useState(true);
  const [saved, setSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirm password do not match.');
      return;
    }

    if (!isApiConfigured) {
      setPwSuccess('Password updated (demo mode).');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      return;
    }

    setPwLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwSuccess(res.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setPwLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Settings</h1>
        <p className="text-sm text-[#94A3B8]">
          Manage company profile, personal account details, and notification preferences.
        </p>
      </div>

      {saved && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-xs">
          <CheckCircle2 className="w-4 h-4" /> Settings saved successfully.
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Company Profile</h2>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">Company Name</label>
            <input
              type="text"
              value={companyName}
              disabled={!canEditCompany}
              readOnly={!canEditCompany}
              onChange={(e) => {
                if (canEditCompany) setCompanyName(e.target.value);
              }}
              className={`w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm ${
                canEditCompany
                  ? 'text-[#F8FAFC]'
                  : 'text-[#94A3B8] opacity-70 cursor-not-allowed'
              }`}
            />
          </div>
        </div>

        <div className="bg-[#151922] border border-white/10 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">User Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">Work Email</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#94A3B8] opacity-70"
              />
            </div>
          </div>
        </div>

        {false && (
          <div className="bg-[#151922] border border-white/10 rounded-2xl p-6 space-y-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Notification Preferences</h2>
            <label className="flex items-center justify-between text-xs text-[#94A3B8] cursor-pointer">
              <span>Email Notifications</span>
              <input
                type="checkbox"
                checked={emailNotifs}
                onChange={(e) => setEmailNotifs(e.target.checked)}
                className="accent-[#2563EB]"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-[#94A3B8] cursor-pointer">
              <span>In-App Real-Time Alerts</span>
              <input
                type="checkbox"
                checked={inAppNotifs}
                onChange={(e) => setInAppNotifs(e.target.checked)}
                className="accent-[#2563EB]"
              />
            </label>
          </div>
        )}

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-sm font-medium cursor-pointer"
        >
          <Save className="w-4 h-4" /> Save Preferences
        </button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="bg-[#151922] border border-white/10 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Change Password</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords(!showPasswords)}
            className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPasswords ? 'Hide' : 'Show'}
          </button>
        </div>

        {pwError && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#EF4444] text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{pwError}</span>
          </div>
        )}

        {pwSuccess && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{pwSuccess}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">Current Password</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">New Password</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">Confirm New Password</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pwLoading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 disabled:opacity-50 text-white text-sm font-medium cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          {pwLoading ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
