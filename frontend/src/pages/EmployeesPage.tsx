import React, { useMemo, useState } from 'react';
import { Plus, Search, Mail, Phone, UserCheck, UserX, Clock, CheckSquare, Eye, EyeOff } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { canManageEmployees } from '../lib/rbac';
import { DepartmentName, Profile, RoleName } from '../types';
import Breadcrumb from '../components/ui/Breadcrumb';
import AsyncDropdown from '../components/ui/AsyncDropdown';

const DEPARTMENTS: DepartmentName[] = [
  'Development',
  'Design',
  'Digital Marketing',
  'Testing / QA',
  'Management',
  'Administration',
];

export default function EmployeesPage() {
  const { employees, setEmployees, projects, tasks, timeLogs } = useData();
  const { user } = useAuth();
  const canManage = user ? canManageEmployees(user.role) : false;

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [selectedEmp, setSelectedEmp] = useState<Profile | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [dept, setDept] = useState<DepartmentName>('Development');
  const [designation, setDesignation] = useState('');
  const [role, setRole] = useState<RoleName>('Developer');

  const filtered = useMemo(() => {
    return employees.filter((e) => {
      if (
        search &&
        !e.full_name.toLowerCase().includes(search.toLowerCase()) &&
        !e.employee_code.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      if (deptFilter !== 'ALL' && e.department !== deptFilter) return false;
      return true;
    });
  }, [employees, search, deptFilter]);

  function handleAddEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password.trim()) return;
    const newEmp: Profile = {
      id: `emp-${Date.now()}`,
      employee_code: `VND-${String(employees.length + 1).padStart(3, '0')}`,
      full_name: fullName.trim(),
      email: email.trim(),
      password: password.trim(),
      phone: phone.trim() || undefined,
      department: dept,
      designation: designation.trim() || 'Software Engineer',
      role,
      joining_date: new Date().toISOString().slice(0, 10),
      status: 'Active',
    };
    setEmployees((prev) => [...prev, newEmp]);
    setShowModal(false);
    setFullName('');
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setPhone('');
    setDesignation('');
  }

  function toggleStatus(empId: string) {
    setEmployees((prev) =>
      prev.map((e) =>
        e.id === empId ? { ...e, status: e.status === 'Active' ? 'Inactive' : 'Active' } : e
      )
    );
    setSelectedEmp((prev) =>
      prev && prev.id === empId
        ? { ...prev, status: prev.status === 'Active' ? 'Inactive' : 'Active' }
        : prev
    );
  }

  if (showModal) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          onBack={() => setShowModal(false)}
          items={[
            { label: 'Employees', onClick: () => setShowModal(false) },
            { label: 'Add Employee' },
          ]}
        />

        <form
          onSubmit={handleAddEmployee}
          className="bg-[#151922] border border-white/10 rounded-2xl p-6 space-y-4"
        >
          <div>
            <h1 className="text-xl font-bold text-[#F8FAFC]">Add Employee</h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              Create a new employee profile and login credentials.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">
                Work Email (Login Username)
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@vnd.io"
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">
                Login Password (min 6 chars)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 pr-10 text-sm text-[#F8FAFC]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-[#94A3B8]">Designation</label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Full-Stack Developer"
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Department</label>
              <AsyncDropdown
                value={dept}
                onChange={(val) => setDept(val as DepartmentName)}
                options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Role</label>
              <AsyncDropdown
                value={role}
                onChange={(val) => setRole(val as RoleName)}
                options={(['Developer', 'QA Tester', 'Team Leader', 'Project Manager', 'Admin'] as RoleName[]).map(
                  (r) => ({ value: r, label: r })
                )}
                searchable={false}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 rounded-xl bg-white/5 text-xs text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-medium cursor-pointer"
            >
              Add Employee
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (selectedEmp) {
    const empTasks = tasks.filter((t) => t.assigned_to === selectedEmp.id);
    const done = empTasks.filter((t) => t.status === 'Completed').length;
    const empHours =
      timeLogs
        .filter((l) => l.employee_id === selectedEmp.id)
        .reduce((acc, l) => acc + l.total_duration_seconds, 0) / 3600;
    const empProjects = projects.filter((p) => p.member_ids.includes(selectedEmp.id));

    return (
      <div className="space-y-6">
        <Breadcrumb
          onBack={() => setSelectedEmp(null)}
          items={[
            { label: 'Employees', onClick: () => setSelectedEmp(null) },
            { label: selectedEmp.full_name },
          ]}
        />

        <div className="bg-[#151922] border border-white/10 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs font-mono text-[#94A3B8]">
                {selectedEmp.employee_code} • {selectedEmp.role}
              </span>
              <h1 className="text-2xl font-bold text-[#F8FAFC] mt-1">{selectedEmp.full_name}</h1>
              <p className="text-sm text-[#94A3B8]">
                {selectedEmp.designation} ({selectedEmp.department})
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                selectedEmp.status === 'Active'
                  ? 'bg-[#22C55E]/15 text-[#22C55E]'
                  : 'bg-[#EF4444]/15 text-[#EF4444]'
              }`}
            >
              {selectedEmp.status}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#94A3B8] bg-[#090B10]/60 p-4 rounded-xl border border-white/5">
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5" />
              <span>{selectedEmp.email}</span>
            </div>
            {selectedEmp.phone && (
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5" />
                <span>{selectedEmp.phone}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#090B10]/60 p-4 rounded-xl border border-white/5">
              <div className="text-xs text-[#94A3B8] flex items-center gap-1">
                <CheckSquare className="w-3.5 h-3.5" /> Tasks
              </div>
              <div className="text-lg font-bold text-[#F8FAFC] mt-1">
                {done}/{empTasks.length}
              </div>
            </div>
            <div className="bg-[#090B10]/60 p-4 rounded-xl border border-white/5">
              <div className="text-xs text-[#94A3B8] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Logged
              </div>
              <div className="text-lg font-bold text-[#F8FAFC] mt-1">
                {empHours.toFixed(1)}h
              </div>
            </div>
            <div className="bg-[#090B10]/60 p-4 rounded-xl border border-white/5">
              <div className="text-xs text-[#94A3B8]">Projects</div>
              <div className="text-lg font-bold text-[#F8FAFC] mt-1">
                {empProjects.length}
              </div>
            </div>
          </div>

          {canManage && (
            <div className="flex justify-end pt-3 border-t border-white/10">
              <button
                onClick={() => toggleStatus(selectedEmp.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                  selectedEmp.status === 'Active'
                    ? 'bg-[#EF4444]/15 text-[#EF4444]'
                    : 'bg-[#22C55E]/15 text-[#22C55E]'
                }`}
              >
                {selectedEmp.status === 'Active' ? (
                  <>
                    <UserX className="w-3.5 h-3.5" /> Deactivate Employee
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5" /> Activate Employee
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Employee Management
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Manage team members, departments, project assignments, and performance.
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Employee
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 bg-[#151922] border border-white/10 rounded-2xl p-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or employee ID..."
            className="w-full bg-[#090B10] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-[#F8FAFC]"
          />
        </div>
        <div className="w-full sm:w-56">
          <AsyncDropdown
            value={deptFilter}
            onChange={setDeptFilter}
            options={[
              { value: 'ALL', label: 'All Departments' },
              ...DEPARTMENTS.map((d) => ({ value: d, label: d })),
            ]}
          />
        </div>
      </div>

      {/* Employee Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {filtered.map((emp) => {
          const initials = emp.full_name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
          return (
            <div
              key={emp.id}
              onClick={() => setSelectedEmp(emp)}
              className="bg-[#151922] border border-white/10 hover:border-[#2563EB]/50 rounded-2xl p-5 cursor-pointer transition-all space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#2563EB]/20 text-[#2563EB] flex items-center justify-center font-semibold text-sm">
                    {initials}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#F8FAFC]">{emp.full_name}</h3>
                    <p className="text-xs text-[#94A3B8]">{emp.designation}</p>
                  </div>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-md font-medium ${
                    emp.status === 'Active'
                      ? 'bg-[#22C55E]/15 text-[#22C55E]'
                      : 'bg-[#EF4444]/15 text-[#EF4444]'
                  }`}
                >
                  {emp.status}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-[#94A3B8]">
                <div className="flex items-center gap-2 truncate">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{emp.email}</span>
                </div>
                {emp.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{emp.phone}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-[#94A3B8]">
                <span>{emp.department}</span>
                <span className="font-mono">{emp.employee_code}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
