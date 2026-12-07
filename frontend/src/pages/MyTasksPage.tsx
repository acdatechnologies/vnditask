import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
} from '@dnd-kit/core';
import {
  Plus,
  Search,
  AlertCircle,
  Clock,
  MessageSquare,
  Paperclip,
  Trash2,
  Edit3,
  Play,
  Square,
  CheckCircle2,
  X,
  Check,
  TrendingUp,
  Calendar,
} from 'lucide-react';
import { TimeLog, useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { canManageTasks } from '../lib/rbac';
import { Task, TaskPriority, TaskStatus } from '../types';
import Breadcrumb from '../components/ui/Breadcrumb';
import AsyncDropdown from '../components/ui/AsyncDropdown';

const COLUMNS: TaskStatus[] = [
  'To Do',
  'In Progress',
  'Completed',
  'On Hold',
];

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  Low: 'bg-slate-500/15 text-slate-300',
  Medium: 'bg-[#2563EB]/15 text-[#2563EB]',
  High: 'bg-[#F59E0B]/15 text-[#F59E0B]',
  Critical: 'bg-[#EF4444]/15 text-[#EF4444]',
};

const STATUS_STYLES: Record<TaskStatus, string> = {
  'To Do': 'bg-slate-500/15 text-slate-300',
  'In Progress': 'bg-violet-500/15 text-violet-400',
  Completed: 'bg-[#22C55E]/15 text-[#22C55E]',
  'On Hold': 'bg-[#F59E0B]/15 text-[#F59E0B]',
};

function KanbanColumn({
  status,
  tasks,
  onSelectTask,
  onNotify,
}: {
  status: TaskStatus;
  tasks: Task[];
  onSelectTask: (t: Task) => void;
  onNotify: (msg: string, variant?: 'success' | 'error') => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-2xl bg-[#11141C] border p-4 min-h-[540px] min-w-[310px] flex-1 transition-colors ${isOver ? 'border-[#2563EB]' : 'border-white/10'
        }`}
    >
      <div className="flex items-center justify-between px-1 pb-3 mb-4 border-b border-white/10">
        <span className="text-xs font-semibold text-[#F8FAFC]">{status}</span>
        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#151922] text-[#94A3B8]">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-3 flex-1">
        {tasks.map((task) => (
          <KanbanCard
            key={task.id}
            task={task}
            onClick={() => onSelectTask(task)}
            onNotify={onNotify}
          />
        ))}
        {tasks.length === 0 && (
          <div className="flex items-center justify-center py-10 text-xs text-[#94A3B8]/60 border border-dashed border-white/5 rounded-xl">
            Drop tasks here
          </div>
        )}
      </div>
    </div>
  );
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function getElapsedSeconds(log: TimeLog | null, nowMs: number): number {
  if (!log) return 0;
  const startMs = new Date(log.start_time).getTime();
  const endPointMs =
    log.status === 'paused' && log.last_paused_at
      ? new Date(log.last_paused_at).getTime()
      : nowMs;
  return Math.max(0, Math.floor((endPointMs - startMs) / 1000) - log.paused_duration_seconds);
}

function KanbanCard({
  task,
  onClick,
  onNotify,
}: {
  task: Task;
  onClick: () => void;
  onNotify: (msg: string, variant?: 'success' | 'error') => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
  });
  const { projects, employees, timeLogs, setTimeLogs, setTasks, setActivityLogs, setNotifications } = useData();
  const { user } = useAuth();
  const project = projects.find((p) => p.id === task.project_id);
  const isOverdue = task.status !== 'Completed' && task.due_date < new Date().toISOString().slice(0, 10);

  const activeUserTimer = useMemo(
    () =>
      timeLogs.find(
        (l) => l.employee_id === user?.id && (l.status === 'running' || l.status === 'paused')
      ) || null,
    [timeLogs, user]
  );

  const isThisTaskActive = activeUserTimer?.task_id === task.id;
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    if (!isThisTaskActive || activeUserTimer?.status !== 'running') return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isThisTaskActive, activeUserTimer?.status]);

  const activeElapsed = isThisTaskActive ? getElapsedSeconds(activeUserTimer, nowMs) : 0;

  const loggedHours = useMemo(() => {
    const completedSeconds = timeLogs
      .filter((l) => l.task_id === task.id && l.status === 'completed')
      .reduce((acc, l) => acc + l.total_duration_seconds, 0);
    return (completedSeconds + activeElapsed) / 3600;
  }, [timeLogs, task.id, activeElapsed]);

  const isTimeExceeded = task.estimated_hours > 0 && loggedHours > task.estimated_hours;
  const exceededNotifiedRef = useRef(false);

  useEffect(() => {
    if (!isThisTaskActive) {
      exceededNotifiedRef.current = false;
      return;
    }
    if (activeUserTimer?.status === 'running' && isTimeExceeded && !exceededNotifiedRef.current) {
      exceededNotifiedRef.current = true;
      onNotify(
        `${task.task_code} exceeded the estimated time (${task.estimated_hours.toFixed(2)}h)`,
        'error'
      );
    }
  }, [isThisTaskActive, activeUserTimer?.status, isTimeExceeded, onNotify, task.task_code, task.estimated_hours]);

  function handleStartTimer(e: React.MouseEvent) {
    e.stopPropagation();
    if (!user || activeUserTimer) return;
    const newLog: TimeLog = {
      id: `tl-${Date.now()}`,
      employee_id: user.id,
      project_id: task.project_id,
      task_id: task.id,
      start_time: new Date().toISOString(),
      end_time: null,
      paused_duration_seconds: 0,
      last_paused_at: null,
      status: 'running',
      total_duration_seconds: 0,
      log_date: new Date().toISOString().slice(0, 10),
      is_manual: false,
    };
    setTimeLogs((prev) => [newLog, ...prev]);
  }

  function handleStopTimer(e: React.MouseEvent) {
    e.stopPropagation();
    if (!activeUserTimer || !isThisTaskActive) return;
    const now = Date.now();
    const endIso = new Date(now).toISOString();
    const finalSeconds = getElapsedSeconds(activeUserTimer, now);
    setTimeLogs((prev) =>
      prev.map((l) =>
        l.employee_id === user?.id &&
        l.task_id === task.id &&
        (l.status === 'running' || l.status === 'paused')
          ? {
              ...l,
              status: 'completed',
              end_time: endIso,
              total_duration_seconds:
                l.id === activeUserTimer.id ? finalSeconds : getElapsedSeconds(l, now),
            }
          : l
      )
    );
  }

  function handleReassign(newAssigneeId: string) {
    if (!newAssigneeId || newAssigneeId === task.assigned_to) return;
    const targetEmp = employees.find((emp) => emp.id === newAssigneeId);
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, assigned_to: newAssigneeId } : t))
    );
    if (user) {
      setActivityLogs((prev) => [
        {
          id: `act-${Date.now()}`,
          actor_id: user.id,
          action: 'Reassigned task',
          entity_type: 'Task',
          details: `Assigned ${task.task_code} to ${targetEmp?.full_name || 'employee'}`,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setNotifications((prev) => [
        {
          id: `n-${Date.now()}`,
          recipient_id: newAssigneeId,
          type: 'New Task Assigned',
          title: 'Task Assigned to You',
          message: `${user.full_name} assigned ${task.task_code} "${task.title}" to you.`,
          is_read: false,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
    onNotify(`${task.task_code} assigned to ${targetEmp?.full_name || 'employee'}`);
  }

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className={`bg-[#151922] border ${isThisTaskActive ? 'border-[#2563EB]/70' : 'border-white/10'
        } hover:border-[#2563EB]/50 rounded-xl p-5 min-h-[175px] flex flex-col justify-between cursor-grab active:cursor-grabbing transition-all space-y-3.5 ${isDragging ? 'opacity-60 shadow-2xl ring-2 ring-[#2563EB]' : ''
        }`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono text-[#94A3B8]">{task.task_code}</span>
          <div className="flex items-center gap-1.5">
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${STATUS_STYLES[task.status]}`}>
              {task.status}
            </span>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${PRIORITY_STYLES[task.priority]}`}>
              {task.priority}
            </span>
          </div>
        </div>

        <h3 className="text-sm font-semibold text-[#F8FAFC] leading-snug line-clamp-2">
          {task.title}
        </h3>

        <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
          <span className="truncate">{project?.name || 'Project'}</span>
          <span className={`shrink-0 ${isOverdue ? 'text-[#EF4444]' : ''}`}>
            {isOverdue && <AlertCircle className="w-3.5 h-3.5 inline mr-1" />}
            {task.due_date}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-3.5 border-t border-white/5 text-xs text-[#94A3B8]">
        <div
          className="flex items-center gap-2.5 min-w-0"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {isThisTaskActive ? (
            <button
              type="button"
              onClick={handleStopTimer}
              title="Stop Timer"
              className="w-6 h-6 rounded-full bg-[#EF4444] hover:bg-red-600 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Square className="w-2.5 h-2.5 fill-current" />
            </button>
          ) : task.status === 'In Progress' ? (
            <button
              type="button"
              onClick={handleStartTimer}
              disabled={Boolean(activeUserTimer)}
              title={activeUserTimer ? 'Stop active timer first' : 'Start Timer'}
              className="w-6 h-6 rounded-full bg-[#2563EB] hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current ml-0.5" />
            </button>
          ) : null}
          <AsyncDropdown
            compact
            value={task.assigned_to}
            onChange={handleReassign}
            title="Assign to project member"
            options={employees
              .filter((emp) => {
                if (emp.id === task.assigned_to) return true;
                if (emp.status !== 'Active') return false;
                if (project && (project.member_ids.length > 0 || project.manager_id)) {
                  return project.member_ids.includes(emp.id) || project.manager_id === emp.id;
                }
                return true;
              })
              .map((emp) => ({
                value: emp.id,
                label: emp.full_name,
                sublabel: emp.role,
              }))}
            searchPlaceholder="Search member..."
          />
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0 font-mono text-[10px] tabular-nums">
          <span
            className={`flex items-center gap-1.5 ${
              isTimeExceeded ? 'text-[#EF4444] font-semibold' : ''
            }`}
          >
            <Clock className="w-3 h-3 shrink-0" />
            <span>{`${loggedHours.toFixed(2)}h / ${task.estimated_hours.toFixed(2)}h`}</span>
          </span>
          {isThisTaskActive && (
            <span
              className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md font-semibold ${
                isTimeExceeded
                  ? 'bg-[#EF4444]/15 text-[#EF4444]'
                  : 'bg-[#22C55E]/15 text-[#22C55E]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                  isTimeExceeded ? 'bg-[#EF4444]' : 'bg-[#22C55E]'
                }`}
              />
              {formatDuration(activeElapsed)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MyTasksPage() {
  const { tasks, setTasks, projects, employees, timeLogs, setActivityLogs, setNotifications } = useData();
  const { user } = useAuth();
  const canManage = user ? canManageTasks(user.role) : false;

  const [search, setSearch] = useState('');
  const [filterProject, setFilterProject] = useState('ALL');
  const [filterPriority, setFilterPriority] = useState('ALL');

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Comment state in detail modal
  const [comments, setComments] = useState<Record<string, { author: string; text: string; time: string }[]>>({});
  const [newComment, setNewComment] = useState('');

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formProject, setFormProject] = useState(projects[0]?.id || '');
  const [formAssignee, setFormAssignee] = useState(employees[0]?.id || '');
  const [formPriority, setFormPriority] = useState<TaskPriority>('Medium');
  const [formStatus, setFormStatus] = useState<TaskStatus>('To Do');
  const [formDue, setFormDue] = useState('2026-12-20');
  const [formHours, setFormHours] = useState('8');

  const [toast, setToast] = useState<{ id: number; message: string; variant: 'success' | 'error' } | null>(null);

  function showToast(message: string, variant: 'success' | 'error' = 'success') {
    const id = Date.now();
    setToast({ id, message, variant });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3000);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (user && t.assigned_to !== user.id) {
        return false;
      }
      if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.task_code.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      if (filterProject !== 'ALL' && t.project_id !== filterProject) return false;
      if (filterPriority !== 'ALL' && t.priority !== filterPriority) return false;
      return true;
    });
  }, [tasks, search, filterProject, filterPriority, user]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;
    const newStatus = over.id as TaskStatus;
    if (!COLUMNS.includes(newStatus)) return;

    const draggedTask = tasks.find((t) => t.id === active.id);
    if (!draggedTask || draggedTask.status === newStatus) return;

    setTasks((prev) =>
      prev.map((t) => (t.id === active.id ? { ...t, status: newStatus } : t))
    );
    if (user) {
      setActivityLogs((prev) => [
        {
          id: `act-${Date.now()}`,
          actor_id: user.id,
          action: 'Updated task status',
          entity_type: 'Task',
          details: `Moved ${draggedTask.task_code} to ${newStatus}`,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      const proj = projects.find((p) => p.id === draggedTask.project_id);
      const notifyIds = new Set<string>(
        employees
          .filter((e) => e.role === 'Super Admin' || e.role === 'Admin' || e.id === proj?.manager_id)
          .map((e) => e.id)
      );
      notifyIds.delete(user.id);
      if (notifyIds.size > 0) {
        const nowIso = new Date().toISOString();
        setNotifications((prev) => [
          ...Array.from(notifyIds).map((rid, idx) => ({
            id: `n-${Date.now()}-${idx}`,
            recipient_id: rid,
            type: 'Task Status Updated' as const,
            title: 'Task Status Updated',
            message: `${user.full_name} moved ${draggedTask.task_code} "${draggedTask.title}" to ${newStatus}.`,
            is_read: false,
            created_at: nowIso,
          })),
          ...prev,
        ]);
      }
    }
    showToast(`${draggedTask.task_code} moved to ${newStatus}`);
  }

  function getAssignableForProject(projectId: string) {
    const proj = projects.find((p) => p.id === projectId);
    if (proj && (proj.member_ids.length > 0 || proj.manager_id)) {
      return employees.filter(
        (e) => e.status === 'Active' && (proj.member_ids.includes(e.id) || proj.manager_id === e.id)
      );
    }
    return employees.filter((e) => e.status === 'Active');
  }

  function openCreate() {
    setEditingTask(null);
    setFormTitle('');
    setFormDesc('');
    const defaultProjId = projects[0]?.id || '';
    const defaultMembers = getAssignableForProject(defaultProjId);
    setFormProject(defaultProjId);
    setFormAssignee(defaultMembers[0]?.id || employees[0]?.id || '');
    setFormPriority('Medium');
    setFormStatus('To Do');
    setFormDue('2026-12-20');
    setFormHours('8');
    setShowCreateModal(true);
  }

  function openEdit(task: Task) {
    setEditingTask(task);
    setFormTitle(task.title);
    setFormDesc(task.description);
    setFormProject(task.project_id);
    setFormAssignee(task.assigned_to);
    setFormPriority(task.priority);
    setFormStatus(task.status);
    setFormDue(task.due_date);
    setFormHours(String(task.estimated_hours));
    setSelectedTask(null);
    setShowCreateModal(true);
  }

  function handleSaveTask(e: React.FormEvent) {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingTask) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTask.id
            ? {
              ...t,
              title: formTitle.trim(),
              description: formDesc.trim(),
              project_id: formProject,
              assigned_to: formAssignee,
              priority: formPriority,
              status: formStatus,
              due_date: formDue,
              estimated_hours: Number(formHours) || 0,
            }
            : t
        )
      );
    } else {
      const newTask: Task = {
        id: `t-${Date.now()}`,
        task_code: `TSK-${Math.floor(500 + Math.random() * 400)}`,
        title: formTitle.trim(),
        description: formDesc.trim(),
        project_id: formProject,
        assigned_to: formAssignee,
        priority: formPriority,
        status: formStatus,
        start_date: '2026-12-06',
        due_date: formDue,
        estimated_hours: Number(formHours) || 0,
        actual_hours: 0,
      };
      setTasks((prev) => [newTask, ...prev]);
      if (formAssignee) {
        setNotifications((prev) => [
          {
            id: `n-${Date.now()}`,
            recipient_id: formAssignee,
            type: 'New Task Assigned',
            title: 'New Task Assigned',
            message: `${user?.full_name || 'Admin'} assigned ${newTask.task_code} "${newTask.title}" to you.`,
            is_read: false,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    }
    setShowCreateModal(false);
  }

  function handleDeleteTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setSelectedTask(null);
  }

  function handleAddComment(taskId: string) {
    if (!newComment.trim()) return;
    setComments((prev) => ({
      ...prev,
      [taskId]: [
        ...(prev[taskId] || []),
        {
          author: user?.full_name || 'User',
          text: newComment.trim(),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    }));
    setNewComment('');
  }

  if (showCreateModal && canManage) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          onBack={() => setShowCreateModal(false)}
          items={
            editingTask
              ? [
                {
                  label: 'My Tasks',
                  onClick: () => {
                    setShowCreateModal(false);
                    setSelectedTask(null);
                  },
                },
                {
                  label: editingTask.task_code,
                  onClick: () => setShowCreateModal(false),
                },
                { label: 'Edit Task' },
              ]
              : [
                { label: 'My Tasks', onClick: () => setShowCreateModal(false) },
                { label: 'New Task' },
              ]
          }
        />

        <form
          onSubmit={handleSaveTask}
          className="bg-[#151922] border border-white/10 rounded-2xl p-6 space-y-4"
        >
          <div>
            <h1 className="text-xl font-bold text-[#F8FAFC]">
              {editingTask ? 'Edit Task' : 'Create New Task'}
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              {editingTask ? 'Update task details and assignment.' : 'Add a new task to the board.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-[#94A3B8]">Task Title</label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Task title"
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-[#94A3B8]">Description</label>
              <textarea
                rows={3}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Task description..."
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Project</label>
              <AsyncDropdown
                value={formProject}
                onChange={(nextProjId) => {
                  setFormProject(nextProjId);
                  const nextMembers = getAssignableForProject(nextProjId);
                  if (!nextMembers.some((m) => m.id === formAssignee)) {
                    setFormAssignee(nextMembers[0]?.id || '');
                  }
                }}
                options={projects.map((p) => ({
                  value: p.id,
                  label: p.name,
                  sublabel: p.project_code,
                }))}
                placeholder="Select project"
                searchPlaceholder="Search projects..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Assignee</label>
              <AsyncDropdown
                value={formAssignee}
                onChange={setFormAssignee}
                options={getAssignableForProject(formProject).map((e) => ({
                  value: e.id,
                  label: e.full_name,
                  sublabel: e.role,
                }))}
                placeholder="Select assignee"
                searchPlaceholder="Search members..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Priority</label>
              <AsyncDropdown
                value={formPriority}
                onChange={(val) => setFormPriority(val as TaskPriority)}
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
                value={formStatus}
                onChange={(val) => setFormStatus(val as TaskStatus)}
                options={COLUMNS.map((s) => ({ value: s, label: s }))}
                searchable={false}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Due Date</label>
              <input
                type="date"
                value={formDue}
                onChange={(e) => setFormDue(e.target.value)}
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#94A3B8]">Estimated Hours</label>
              <input
                type="number"
                min="1"
                value={formHours}
                onChange={(e) => setFormHours(e.target.value)}
                placeholder="Est. Hours"
                className="w-full bg-[#090B10] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="px-4 py-2 rounded-xl bg-white/5 text-xs text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-medium cursor-pointer"
            >
              {editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (() => {
    const myTasks = tasks.filter((t) => !user || t.assigned_to === user.id);
    const totalAssigned = myTasks.length;
    const completedCount = myTasks.filter((t) => t.status === 'Completed').length;
    const inProgressCount = myTasks.filter((t) => t.status === 'In Progress').length;
    const todayStr = new Date().toISOString().slice(0, 10);
    const overdueCount = myTasks.filter(
      (t) => t.status !== 'Completed' && t.due_date < todayStr
    ).length;
    const completionRate =
      totalAssigned > 0 ? Math.round((completedCount / totalAssigned) * 100) : 0;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">My Tasks</h1>
            <p className="text-xs text-[#94A3B8]">
              {totalAssigned} {totalAssigned === 1 ? 'task' : 'tasks'} assigned to you
            </p>
          </div>
          {canManage && (
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-sm font-medium transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              New Task
            </button>
          )}
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Card 1: MY COMPLETION */}
          <div className="bg-[#11141C] border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  My Completion
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-[#F8FAFC]">{completedCount}</span>
                  <span className="text-xs text-[#94A3B8]">tasks done</span>
                </div>
              </div>
              <Check className="w-5 h-5 text-[#94A3B8]/50 shrink-0" />
            </div>
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#22C55E] rounded-full transition-all duration-300"
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>

          {/* Card 2: ACTIVE WORK */}
          <div className="bg-[#11141C] border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Active Work
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-[#F8FAFC]">{inProgressCount}</span>
                  <span className="text-xs text-[#94A3B8]">in progress</span>
                </div>
              </div>
              <TrendingUp className="w-5 h-5 text-[#94A3B8]/50 shrink-0" />
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Total {totalAssigned} Assigned Items
            </div>
          </div>

          {/* Card 3: ATTENTION NEEDED */}
          <div className="bg-[#11141C] border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Attention Needed
                </div>
                <div className="flex items-baseline gap-2">
                  <span
                    className={`text-2xl font-bold ${
                      overdueCount > 0 ? 'text-[#EF4444]' : 'text-[#F8FAFC]'
                    }`}
                  >
                    {overdueCount}
                  </span>
                  <span className="text-xs text-[#94A3B8]">overdue tasks</span>
                </div>
              </div>
              <div
                className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${
                  overdueCount > 0
                    ? 'border-[#EF4444]/40 text-[#EF4444]'
                    : 'border-[#EF4444]/25 text-[#EF4444]/60'
                }`}
              >
                <AlertCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xs text-[#94A3B8]">
              {overdueCount === 0
                ? 'Clear of overdue items'
                : `${overdueCount} task${overdueCount > 1 ? 's' : ''} past due date`}
            </div>
          </div>

          {/* Card 4: EFFICIENCY INDEX */}
          <div className="bg-[#11141C] border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Efficiency Index
                </div>
                <div className="text-2xl font-bold text-[#F8FAFC]">{completionRate}%</div>
                <div className="text-xs text-[#94A3B8]">Overall completion rate</div>
              </div>
              <Calendar className="w-5 h-5 text-[#94A3B8]/50 shrink-0" />
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
              Personal Dashboard
            </div>
          </div>
        </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-[#151922] border border-white/10 rounded-2xl p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search task title or ID..."
            className="w-full h-10 bg-[#090B10] border border-white/10 rounded-xl pl-9 pr-3 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <AsyncDropdown
          value={filterProject}
          onChange={setFilterProject}
          options={[
            { value: 'ALL', label: 'All Projects' },
            ...projects.map((p) => ({ value: p.id, label: p.name, sublabel: p.project_code })),
          ]}
          searchPlaceholder="Search projects..."
        />

        <AsyncDropdown
          value={filterPriority}
          onChange={setFilterPriority}
          options={[
            { value: 'ALL', label: 'All Priorities' },
            ...(['Low', 'Medium', 'High', 'Critical'] as TaskPriority[]).map((p) => ({
              value: p,
              label: p,
            })),
          ]}
          searchable={false}
          menuAlign="right"
        />
      </div>

      {/* Kanban Board */}
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex flex-col md:flex-row gap-5 overflow-x-auto pb-2">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col}
              status={col}
              tasks={filteredTasks.filter((t) => t.status === col)}
              onSelectTask={setSelectedTask}
              onNotify={showToast}
            />
          ))}
        </div>
      </DndContext>

      {/* Task Detail Right Side Panel */}
      {selectedTask && (() => {
        const detailProject = projects.find((p) => p.id === selectedTask.project_id);
        const detailAssignee = employees.find((e) => e.id === selectedTask.assigned_to);
        const detailLoggedHours =
          timeLogs
            .filter((l) => l.task_id === selectedTask.id && l.status === 'completed')
            .reduce((acc, l) => acc + l.total_duration_seconds, 0) / 3600;
        const taskComments = comments[selectedTask.id] || [];

        return (
          <div className="fixed inset-0 z-50 flex justify-end">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setSelectedTask(null)}
            />
            <aside className="relative z-10 w-full max-w-lg h-full bg-[#11141C] border-l border-white/10 shadow-2xl flex flex-col">
              {/* Header */}
              <div className="flex items-start justify-between gap-4 px-6 py-5 bg-[#151922] border-b border-white/10 shrink-0">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white/5 text-[#94A3B8]">
                      {selectedTask.task_code}
                    </span>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${PRIORITY_STYLES[selectedTask.priority]}`}>
                      {selectedTask.priority}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-[#2563EB]/15 text-[#2563EB]">
                      {selectedTask.status}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-[#F8FAFC] leading-snug break-words">
                    {selectedTask.title}
                  </h2>
                  {detailProject && (
                    <p className="text-xs text-[#94A3B8]">{detailProject.name}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTask(null)}
                  className="p-2 rounded-xl bg-white/5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  aria-label="Close panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Description */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Description
                  </div>
                  <div className="bg-[#151922] border border-white/5 rounded-xl p-4 text-xs text-[#94A3B8] leading-relaxed">
                    {selectedTask.description || 'No description provided.'}
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Task Details
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[#151922] border border-white/5 rounded-xl p-3.5 space-y-1">
                      <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Assignee</div>
                      <div className="flex items-center gap-2 text-xs font-medium text-[#F8FAFC]">
                        <span className="w-5 h-5 rounded-full bg-[#2563EB]/20 text-[#2563EB] text-[10px] font-bold flex items-center justify-center uppercase shrink-0">
                          {(detailAssignee?.full_name || 'U').charAt(0)}
                        </span>
                        <span className="truncate">{detailAssignee?.full_name || 'Unassigned'}</span>
                      </div>
                    </div>

                    <div className="bg-[#151922] border border-white/5 rounded-xl p-3.5 space-y-1">
                      <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Due Date</div>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[#F8FAFC]">
                        <Clock className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <span>{selectedTask.due_date}</span>
                      </div>
                    </div>

                    <div className="bg-[#151922] border border-white/5 rounded-xl p-3.5 space-y-1">
                      <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Time Logged</div>
                      <div className="text-xs font-mono font-medium text-[#22C55E]">
                        {detailLoggedHours.toFixed(2)}h / {selectedTask.estimated_hours.toFixed(2)}h
                      </div>
                    </div>

                    <div className="bg-[#151922] border border-white/5 rounded-xl p-3.5 space-y-1">
                      <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Attachments</div>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>0 files</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Comments */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Comments ({taskComments.length})
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {taskComments.length === 0 ? (
                      <div className="bg-[#151922] border border-dashed border-white/10 rounded-xl p-4 text-center text-xs text-[#94A3B8]/70">
                        No comments yet. Start the conversation below.
                      </div>
                    ) : (
                      taskComments.map((c, idx) => (
                        <div key={idx} className="bg-[#151922] border border-white/5 rounded-xl p-3.5 text-xs space-y-1">
                          <div className="flex items-center justify-between text-[#94A3B8]">
                            <span className="font-semibold text-[#F8FAFC]">{c.author}</span>
                            <span className="text-[10px]">{c.time}</span>
                          </div>
                          <p className="text-[#94A3B8] leading-relaxed">{c.text}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Pinned Bottom Bar: Comment Input + Admin Actions */}
              <div className="border-t border-white/10 bg-[#151922] p-4 space-y-3 shrink-0">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddComment(selectedTask.id);
                      }
                    }}
                    placeholder="Write a comment..."
                    className="flex-1 bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#2563EB]"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddComment(selectedTask.id)}
                    className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    Post
                  </button>
                </div>

                {canManage && (
                  <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(selectedTask.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 text-[#EF4444] text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(selectedTask)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Task
                    </button>
                  </div>
                )}
              </div>
            </aside>
          </div>
        );
      })()}

      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#151922] border ${
            toast.variant === 'error' ? 'border-[#EF4444]/40' : 'border-[#22C55E]/40'
          } text-[#F8FAFC] text-xs font-medium shadow-2xl`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
      </div>
    );
  })();
}
