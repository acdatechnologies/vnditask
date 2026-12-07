import { useState } from 'react';
import { Shield, KeyRound, Activity } from 'lucide-react';
import { useData } from '../context/DataContext';
import { RoleName } from '../types';
import AsyncDropdown from '../components/ui/AsyncDropdown';

const ROLES: RoleName[] = [
  'Super Admin',
  'Admin',
  'Project Manager',
  'Team Leader',
  'Developer',
  'QA Tester',
];

export default function AdministrationPage() {
  const { employees, setEmployees, activityLogs } = useData();
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  function updateRole(empId: string, role: RoleName) {
    setEmployees((prev) => prev.map((e) => (e.id === empId ? { ...e, role } : e)));
  }

  function toggleActive(empId: string) {
    setEmployees((prev) =>
      prev.map((e) =>
        e.id === empId ? { ...e, status: e.status === 'Active' ? 'Inactive' : 'Active' } : e
      )
    );
  }

  function triggerPasswordReset(email: string) {
    setResetMessage(`Password reset email queued for ${email}`);
    setTimeout(() => setResetMessage(null), 3500);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Administration</h1>
        <p className="text-sm text-[#94A3B8]">
          Manage user accounts, role-based access control, and system activity logs.
        </p>
      </div>

      {resetMessage && (
        <div className="p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-xs">
          {resetMessage}
        </div>
      )}

      {/* User & Role Management */}
      <div className="bg-[#151922] border border-white/10 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
          <Shield className="w-4 h-4 text-[#2563EB]" /> User & Role Management
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#11141C] text-[#94A3B8] border-b border-white/10">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 text-[#F8FAFC] font-medium">{emp.full_name}</td>
                  <td className="px-4 py-3 text-[#94A3B8]">{emp.email}</td>
                  <td className="px-4 py-3 w-48">
                    <AsyncDropdown
                      value={emp.role}
                      onChange={(val) => updateRole(emp.id, val as RoleName)}
                      options={ROLES.map((r) => ({ value: r, label: r }))}
                      searchable={false}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(emp.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                        emp.status === 'Active'
                          ? 'bg-[#22C55E]/15 text-[#22C55E]'
                          : 'bg-[#EF4444]/15 text-[#EF4444]'
                      }`}
                    >
                      {emp.status}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => triggerPasswordReset(emp.email)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" /> Reset Password
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Activity Logs */}
      <div className="bg-[#151922] border border-white/10 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
          <Activity className="w-4 h-4 text-[#8B5CF6]" /> System Activity Logs
        </div>
        <div className="space-y-2">
          {activityLogs.map((log) => {
            const actor = employees.find((e) => e.id === log.actor_id);
            return (
              <div
                key={log.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-[#090B10]/60 border border-white/5 text-xs"
              >
                <div>
                  <span className="font-medium text-[#F8FAFC]">{actor?.full_name || 'System'}</span>{' '}
                  <span className="text-[#94A3B8]">— {log.action}: {log.details}</span>
                </div>
                <span className="text-[11px] text-[#94A3B8] font-mono">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
