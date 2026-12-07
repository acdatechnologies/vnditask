import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Calendar,
  Users,
  Trash2,
  Edit3,
  FileText,
  CheckCircle2,
  Check,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { canManageProjects } from '../lib/rbac';
import { Project, ProjectStatus, TaskPriority } from '../types';
import Breadcrumb from '../components/ui/Breadcrumb';
import AsyncDropdown from '../components/ui/AsyncDropdown';

const STATUS_BADGE: Record<ProjectStatus, string> = {
  Planning: 'bg-[#8B5CF6]/15 text-[#8B5CF6]',
  Active: 'bg-[#2563EB]/15 text-[#2563EB]',
  'On Hold': 'bg-[#F59E0B]/15 text-[#F59E0B]',
  Completed: 'bg-[#22C55E]/15 text-[#22C55E]',
  Cancelled: 'bg-[#EF4444]/15 text-[#EF4444]',
};

export default function ProjectsPage() {
  const { projects, setProjects, tasks, employees } = useData();
  const { user } = useAuth();
  const canManage = user ? canManageProjects(user.role) : false;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [desc, setDesc] = useState('');
  const [managerId, setManagerId] = useState(employees[0]?.id || '');
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [deadline, setDeadline] = useState('2027-02-01');
  const [budget, setBudget] = useState('50000');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [status, setStatus] = useState<ProjectStatus>('Planning');

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (!canManage && user && !p.member_ids.includes(user.id) && p.manager_id !== user.id) {
        return false;
      }
      if (
        search &&
        !p.name.toLowerCase().includes(search.toLowerCase()) &&
        !p.client_name.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      return true;
    });
  }, [projects, search, statusFilter, canManage, user]);

  function openCreate() {
    setEditing(null);
    setName('');
    setClient('');
    setDesc('');
    setManagerId(user?.id || employees[0]?.id || '');
    setMemberIds([]);
    setMemberSearch('');
    setStartDate('2026-12-01');
    setDeadline('2027-02-01');
    setBudget('50000');
    setPriority('Medium');
    setStatus('Planning');
    setShowModal(true);
  }

  function openEdit(p: Project) {
    setEditing(p);
    setName(p.name);
    setClient(p.client_name);
    setDesc(p.description);
    setManagerId(p.manager_id);
    setMemberIds(p.member_ids || []);
    setMemberSearch('');
    setStartDate(p.start_date);
    setDeadline(p.deadline);
    setBudget(String(p.budget || ''));
    setPriority(p.priority);
    setStatus(p.status);
    setSelectedProject(null);
    setShowModal(true);
  }

  function toggleMember(empId: string) {
    setMemberIds((prev) =>
      prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId]
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !client.trim()) return;
    if (editing) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === editing.id
            ? {
                ...p,
                name: name.trim(),
                client_name: client.trim(),
                description: desc.trim(),
                manager_id: managerId,
                member_ids: memberIds,
                start_date: startDate,
                deadline,
                budget: Number(budget) || undefined,
                priority,
                status,
              }
            : p
        )
      );
    } else {
      const newProj: Project = {
        id: `proj-${Date.now()}`,
        project_code: `PRJ-${Math.floor(200 + Math.random() * 700)}`,
        name: name.trim(),
        client_name: client.trim(),
        description: desc.trim(),
        manager_id: managerId,
        member_ids: memberIds,
        start_date: startDate,
        deadline,
        budget: Number(budget) || undefined,
        priority,
        status,
        progress_percentage: 0,
      };
      setProjects((prev) => [newProj, ...prev]);
    }
    setShowModal(false);
  }

  function handleDelete(id: string) {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setConfirmDeleteId(null);
    setSelectedProject(null);
  }

  if (showModal) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          onBack={() => setShowModal(false)}
          items={
            editing
              ? [
                  {
                    label: 'Projects',
                    onClick: () => {
                      setShowModal(false);
                      setSelectedProject(null);
                    },
                  },
                  {
                    label: editing.name,
                    onClick: () => setShowModal(false),
                  },
                  { label: 'Edit Project' },
                ]
              : [
                  { label: 'Projects', onClick: () => setShowModal(false) },
                  { label: 'New Project' },
                ]
          }
        />

        <form
          onSubmit={handleSave}
          className="bg-[#151922] border border-white/10 rounded-2xl p-6 space-y-4"
        >
          <div>
            <h1 className="text-xl font-bold text-[#F8FAFC]">
              {editing ? 'Edit Project' : 'Create New Project'}
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              {editing ? 'Update project details and schedule.' : 'Set up a new client project.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Project Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Project Name"
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Client Name</label>
              <input
                type="text"
                required
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="Client Name"
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-[#94A3B8]">Description</label>
              <textarea
                rows={3}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Project description..."
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Priority</label>
              <AsyncDropdown
                value={priority}
                onChange={(val) => setPriority(val as TaskPriority)}
                options={(['Low', 'Medium', 'High', 'Critical'] as TaskPriority[]).map((p) => ({
                  value: p,
                  label: p,
                }))}
                searchable={false}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Status</label>
              <AsyncDropdown
                value={status}
                onChange={(val) => setStatus(val as ProjectStatus)}
                options={(['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'] as ProjectStatus[]).map(
                  (s) => ({ value: s, label: s })
                )}
                searchable={false}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-3 sm:col-span-2 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-[#94A3B8]">
                    Assign Team Members
                  </label>
                  <span className="px-2 py-0.5 rounded-full bg-[#2563EB]/15 text-[#2563EB] text-[11px] font-medium">
                    {memberIds.length} selected
                  </span>
                </div>
                {memberIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMemberIds([])}
                    className="text-[11px] text-[#94A3B8] hover:text-[#EF4444] transition-colors cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {/* Selected Member Chips */}
              {memberIds.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {memberIds.map((id) => {
                    const emp = employees.find((e) => e.id === id);
                    if (!emp) return null;
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-full bg-[#2563EB]/15 border border-[#2563EB]/30 text-xs text-[#F8FAFC]"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center uppercase">
                          {emp.full_name.charAt(0)}
                        </span>
                        <span className="font-medium">{emp.full_name}</span>
                        <button
                          type="button"
                          onClick={() => toggleMember(id)}
                          className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                          aria-label={`Remove ${emp.full_name}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Search + Interactive Member Cards */}
              <div className="bg-[#090B10] border border-white/10 rounded-xl p-3 space-y-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search employees by name or role..."
                    className="w-full bg-[#151922] border border-white/10 rounded-lg pl-8 pr-3 py-2 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  {employees
                    .filter((emp) => {
                      const q = memberSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        emp.full_name.toLowerCase().includes(q) ||
                        emp.role.toLowerCase().includes(q) ||
                        emp.department.toLowerCase().includes(q)
                      );
                    })
                    .map((emp) => {
                      const selected = memberIds.includes(emp.id);
                      return (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => toggleMember(emp.id)}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#2563EB]/12 border-[#2563EB]/50 shadow-sm'
                              : 'bg-[#151922]/70 border-white/5 hover:border-white/20 hover:bg-[#151922]'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold uppercase shrink-0 ${
                              selected
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-white/10 text-[#94A3B8]'
                            }`}
                          >
                            {emp.full_name.charAt(0)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-[#F8FAFC] truncate">
                              {emp.full_name}
                            </div>
                            <div className="text-[10px] text-[#94A3B8] truncate">
                              {emp.role} • {emp.department}
                            </div>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                              selected
                                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                                : 'border-white/20 text-transparent'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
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
              {editing ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (selectedProject) {
    const projectTasks = tasks.filter((t) => t.project_id === selectedProject.id);

    return (
      <div className="space-y-6">
        <Breadcrumb
          onBack={() => {
            setSelectedProject(null);
            setConfirmDeleteId(null);
          }}
          items={[
            {
              label: 'Projects',
              onClick: () => {
                setSelectedProject(null);
                setConfirmDeleteId(null);
              },
            },
            { label: selectedProject.name },
          ]}
        />

        <div className="bg-[#151922] border border-white/10 rounded-2xl p-6 space-y-5">
          <div>
            <span className="text-xs font-mono text-[#94A3B8]">
              {selectedProject.project_code} • {selectedProject.client_name}
            </span>
            <h1 className="text-2xl font-bold text-[#F8FAFC] mt-1">{selectedProject.name}</h1>
          </div>

          <p className="text-sm text-[#94A3B8]">{selectedProject.description}</p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#090B10]/60 p-4 rounded-xl border border-white/5 text-xs">
            <div>
              <span className="text-[#94A3B8]">Status:</span>{' '}
              <span className="text-[#F8FAFC] font-medium">{selectedProject.status}</span>
            </div>
            <div>
              <span className="text-[#94A3B8]">Priority:</span>{' '}
              <span className="text-[#F8FAFC] font-medium">{selectedProject.priority}</span>
            </div>
            <div>
              <span className="text-[#94A3B8]">Budget:</span>{' '}
              <span className="text-[#F8FAFC] font-medium">
                ${selectedProject.budget?.toLocaleString() || 'N/A'}
              </span>
            </div>
            <div>
              <span className="text-[#94A3B8]">Start:</span>{' '}
              <span className="text-[#F8FAFC] font-medium">{selectedProject.start_date}</span>
            </div>
            <div>
              <span className="text-[#94A3B8]">Deadline:</span>{' '}
              <span className="text-[#F8FAFC] font-medium">{selectedProject.deadline}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
            <FileText className="w-4 h-4" />
            <span>Project Documents: Architecture_Spec.pdf</span>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-[#94A3B8]">
              Assigned Team Members ({selectedProject.member_ids.length})
            </div>
            {selectedProject.member_ids.length === 0 ? (
              <div className="text-xs text-[#94A3B8]/70">No team members assigned yet.</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {selectedProject.member_ids.map((id) => {
                  const member = employees.find((e) => e.id === id);
                  if (!member) return null;
                  return (
                    <span
                      key={id}
                      className="px-2.5 py-1 rounded-lg bg-[#090B10]/80 border border-white/10 text-xs text-[#F8FAFC]"
                    >
                      {member.full_name}{' '}
                      <span className="text-[#94A3B8] text-[10px]">({member.role})</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F8FAFC]">
                Project Tasks ({projectTasks.length})
              </h2>
              <span className="text-xs text-[#94A3B8]">
                {projectTasks.filter((t) => t.status === 'Completed').length}/{projectTasks.length} completed
              </span>
            </div>

            {projectTasks.length === 0 ? (
              <div className="bg-[#090B10]/60 border border-white/5 rounded-xl p-4 text-xs text-[#94A3B8]">
                No tasks created for this project yet.
              </div>
            ) : (
              <div className="space-y-2">
                {projectTasks.map((t) => {
                  const assignee = employees.find((e) => e.id === t.assigned_to);
                  return (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-3 bg-[#090B10]/60 border border-white/5 rounded-xl p-3.5 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[#94A3B8]">{t.task_code}</span>
                          <span className="font-semibold text-[#F8FAFC] truncate">{t.title}</span>
                        </div>
                        <div className="text-[#94A3B8]">
                          Assigned to: <span className="text-[#F8FAFC]">{assignee?.full_name || 'Unassigned'}</span> • Due: {t.due_date}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded-full bg-white/5 text-[#94A3B8]">
                          {t.priority}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#2563EB]/15 text-[#2563EB] font-medium">
                          {t.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {canManage && (
            <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
              {confirmDeleteId === selectedProject.id ? (
                <>
                  <span className="text-xs text-[#EF4444] self-center mr-2">
                    Confirm delete?
                  </span>
                  <button
                    onClick={() => handleDelete(selectedProject.id)}
                    className="px-3 py-2 rounded-xl bg-[#EF4444] text-white text-xs font-medium cursor-pointer"
                  >
                    Yes, Delete
                  </button>
                  <button
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-3 py-2 rounded-xl bg-white/5 text-xs text-[#94A3B8] cursor-pointer"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setConfirmDeleteId(selectedProject.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EF4444]/15 text-[#EF4444] text-xs font-medium cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                  <button
                    onClick={() => openEdit(selectedProject)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-medium cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Project
                  </button>
                </>
              )}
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
            Project Management
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Track client deliverables, timelines, budgets, and team assignments.
          </p>
        </div>
        {canManage && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Project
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
            placeholder="Search projects or clients..."
            className="w-full bg-[#090B10] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-[#F8FAFC]"
          />
        </div>
        <div className="w-full sm:w-48">
          <AsyncDropdown
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'ALL', label: 'All Statuses' },
              ...(['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'] as ProjectStatus[]).map(
                (s) => ({ value: s, label: s })
              ),
            ]}
            searchable={false}
            menuAlign="right"
          />
        </div>
      </div>

      {/* Project Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((p) => {
          const manager = employees.find((e) => e.id === p.manager_id);
          const projTasks = tasks.filter((t) => t.project_id === p.id);
          const doneTasks = projTasks.filter((t) => t.status === 'Completed').length;

          return (
            <div
              key={p.id}
              onClick={() => setSelectedProject(p)}
              className="bg-[#151922] border border-white/10 hover:border-[#2563EB]/50 rounded-2xl p-5 cursor-pointer transition-all space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono text-[#94A3B8]">{p.project_code}</span>
                  <h3 className="text-base font-semibold text-[#F8FAFC] mt-0.5">{p.name}</h3>
                  <p className="text-xs text-[#94A3B8]">{p.client_name}</p>
                </div>
                <span className={`text-[11px] font-medium px-2.5 py-1 rounded-lg ${STATUS_BADGE[p.status]}`}>
                  {p.status}
                </span>
              </div>

              <p className="text-xs text-[#94A3B8] line-clamp-2">{p.description}</p>

              {/* Progress */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#94A3B8]">Progress</span>
                  <span className="text-[#F8FAFC] font-medium">{p.progress_percentage}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#090B10] overflow-hidden">
                  <div
                    className="h-full bg-[#2563EB] rounded-full transition-all"
                    style={{ width: `${p.progress_percentage}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/5 text-xs text-[#94A3B8]">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  {manager?.full_name.split(' ')[0] || 'PM'} ({p.member_ids.length})
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
                  {doneTasks}/{projTasks.length} tasks
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {p.deadline}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
