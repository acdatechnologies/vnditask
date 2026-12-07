import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useData } from '../context/DataContext';
import AsyncDropdown from '../components/ui/AsyncDropdown';

const COLORS = ['#2563EB', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6'];

export default function ReportsPage() {
  const { projects, tasks, employees, timeLogs } = useData();
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [employeeFilter, setEmployeeFilter] = useState('ALL');

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (projectFilter !== 'ALL' && t.project_id !== projectFilter) return false;
      if (employeeFilter !== 'ALL' && t.assigned_to !== employeeFilter) return false;
      return true;
    });
  }, [tasks, projectFilter, employeeFilter]);

  const taskStatusData = useMemo(() => {
    const map: Record<string, number> = {};
    filteredTasks.forEach((t) => {
      map[t.status] = (map[t.status] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredTasks]);

  const projectHoursData = useMemo(() => {
    return projects.map((p) => {
      const hrs =
        timeLogs
          .filter((l) => l.project_id === p.id)
          .reduce((a, b) => a + b.total_duration_seconds, 0) / 3600;
      return { name: p.project_code, hours: Number(hrs.toFixed(1)) };
    });
  }, [projects, timeLogs]);

  function exportCSV() {
    const headers = ['Task Code', 'Title', 'Status', 'Priority', 'Due Date', 'Est Hours', 'Actual Hours'];
    const rows = filteredTasks.map((t) => [
      t.task_code,
      `"${t.title.replace(/"/g, '""')}"`,
      t.status,
      t.priority,
      t.due_date,
      t.estimated_hours,
      t.actual_hours,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vnd-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Reports & Analytics
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Project performance, task completion, and time utilization insights.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-medium cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#151922] border border-white/10 text-[#F8FAFC] text-xs font-medium cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print / PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#151922] border border-white/10 rounded-2xl p-4 max-w-xl">
        <AsyncDropdown
          value={projectFilter}
          onChange={setProjectFilter}
          options={[
            { value: 'ALL', label: 'All Projects' },
            ...projects.map((p) => ({ value: p.id, label: p.name, sublabel: p.project_code })),
          ]}
          searchPlaceholder="Search projects..."
        />
        <AsyncDropdown
          value={employeeFilter}
          onChange={setEmployeeFilter}
          options={[
            { value: 'ALL', label: 'All Employees' },
            ...employees.map((e) => ({ value: e.id, label: e.full_name, sublabel: e.role })),
          ]}
          searchPlaceholder="Search employees..."
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">Task Status Breakdown</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={taskStatusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85}>
                  {taskStatusData.map((entry, idx) => (
                    <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#11141C', borderColor: '#334155', borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">Project-wise Time Utilization (Hours)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectHoursData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#11141C', borderColor: '#334155', borderRadius: 12 }} />
                <Bar dataKey="hours" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
