import { useMemo, useState } from 'react';
import {
  FolderKanban,
  Activity,
  Users,
  CheckSquare,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useData } from '../context/DataContext';

type DateRangeFilter = 'Today' | 'This Week' | 'This Month' | 'Custom Range';

const STATUS_COLORS: Record<string, string> = {
  Active: '#2563EB',
  Completed: '#22C55E',
  Planning: '#8B5CF6',
  'On Hold': '#F59E0B',
  Cancelled: '#EF4444',
};

export default function DashboardPage() {
  const { projects, employees, tasks, activityLogs } = useData();
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('This Month');
  const [customStart, setCustomStart] = useState('2026-11-01');
  const [customEnd, setCustomEnd] = useState('2026-12-31');

  const todayStr = '2026-12-06';

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (dateFilter === 'Today') return t.due_date === todayStr || t.start_date === todayStr;
      if (dateFilter === 'This Week') return t.due_date >= '2026-11-30' && t.due_date <= '2026-12-07';
      if (dateFilter === 'This Month') return t.due_date >= '2026-12-01' && t.due_date <= '2026-12-31' || t.status === 'Completed';
      if (dateFilter === 'Custom Range') return t.due_date >= customStart && t.due_date <= customEnd;
      return true;
    });
  }, [tasks, dateFilter, customStart, customEnd]);

  const stats = useMemo(() => {
    const totalProjects = projects.length;
    const activeProjects = projects.filter((p) => p.status === 'Active').length;
    const totalEmployees = employees.filter((e) => e.status === 'Active').length;
    const totalTasks = filteredTasks.length;
    const completedTasks = filteredTasks.filter((t) => t.status === 'Completed').length;
    const pendingTasks = filteredTasks.filter((t) => t.status !== 'Completed').length;
    const overdueTasks = filteredTasks.filter(
      (t) => t.status !== 'Completed' && t.due_date < todayStr
    ).length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return {
      totalProjects,
      activeProjects,
      totalEmployees,
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      completionRate,
    };
  }, [projects, employees, filteredTasks]);

  const weeklyData = [
    { day: 'Mon', completed: 3, pending: 2 },
    { day: 'Tue', completed: 4, pending: 3 },
    { day: 'Wed', completed: 2, pending: 4 },
    { day: 'Thu', completed: 5, pending: 2 },
    { day: 'Fri', completed: 6, pending: 3 },
    { day: 'Sat', completed: 2, pending: 1 },
    { day: 'Sun', completed: 1, pending: 1 },
  ];

  const monthlyProgressData = [
    { month: 'Jul', progress: 28 },
    { month: 'Aug', progress: 42 },
    { month: 'Sep', progress: 55 },
    { month: 'Oct', progress: 64 },
    { month: 'Nov', progress: 78 },
    { month: 'Dec', progress: stats.completionRate || 56 },
  ];

  const projectStatusData = useMemo(() => {
    const counts: Record<string, number> = {};
    projects.forEach((p) => {
      counts[p.status] = (counts[p.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [projects]);

  const teamWorkloadData = useMemo(() => {
    return employees.slice(0, 6).map((emp) => {
      const empTasks = tasks.filter((t) => t.assigned_to === emp.id);
      return {
        name: emp.full_name.split(' ')[0],
        active: empTasks.filter((t) => t.status !== 'Completed').length,
        completed: empTasks.filter((t) => t.status === 'Completed').length,
      };
    });
  }, [employees, tasks]);

  const upcomingDeadlines = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'Completed')
      .sort((a, b) => a.due_date.localeCompare(b.due_date))
      .slice(0, 5);
  }, [tasks]);

  const recentTasks = useMemo(() => tasks.slice(0, 5), [tasks]);

  const summaryCards = [
    { label: 'Total Projects', value: stats.totalProjects, icon: FolderKanban, color: 'text-[#2563EB]', bg: 'bg-[#2563EB]/15' },
    { label: 'Active Projects', value: stats.activeProjects, icon: Activity, color: 'text-[#8B5CF6]', bg: 'bg-[#8B5CF6]/15' },
    { label: 'Total Employees', value: stats.totalEmployees, icon: Users, color: 'text-[#22C55E]', bg: 'bg-[#22C55E]/15' },
    { label: 'Total Tasks', value: stats.totalTasks, icon: CheckSquare, color: 'text-[#2563EB]', bg: 'bg-[#2563EB]/15' },
    { label: 'Completed Tasks', value: stats.completedTasks, icon: CheckCircle2, color: 'text-[#22C55E]', bg: 'bg-[#22C55E]/15' },
    { label: 'Pending Tasks', value: stats.pendingTasks, icon: Clock, color: 'text-[#F59E0B]', bg: 'bg-[#F59E0B]/15' },
    { label: 'Overdue Tasks', value: stats.overdueTasks, icon: AlertTriangle, color: 'text-[#EF4444]', bg: 'bg-[#EF4444]/15' },
    { label: 'Completion Rate', value: `${stats.completionRate}%`, icon: TrendingUp, color: 'text-[#8B5CF6]', bg: 'bg-[#8B5CF6]/15' },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Date Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Executive Dashboard
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Real-time overview of company projects, tasks, and team performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['Today', 'This Week', 'This Month', 'Custom Range'] as DateRangeFilter[]).map((f) => (
            <button
              key={f}
              onClick={() => setDateFilter(f)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                dateFilter === f
                  ? 'bg-[#2563EB] border-[#2563EB] text-white'
                  : 'bg-[#151922] border-white/10 text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {dateFilter === 'Custom Range' && (
        <div className="flex flex-wrap items-center gap-3 bg-[#151922] border border-white/10 rounded-xl p-3">
          <Calendar className="w-4 h-4 text-[#94A3B8]" />
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="bg-[#090B10] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-[#F8FAFC]"
          />
          <span className="text-xs text-[#94A3B8]">to</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="bg-[#090B10] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-[#F8FAFC]"
          />
        </div>
      )}

      {/* 8 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-[#151922] border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#94A3B8]">{card.label}</span>
                <div className={`w-9 h-9 rounded-xl ${card.bg} ${card.color} flex items-center justify-center`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold text-[#F8FAFC]">{card.value}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">Weekly Task Completion</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#11141C', borderColor: '#334155', borderRadius: 12 }}
                />
                <Bar dataKey="completed" name="Completed" fill="#22C55E" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">Monthly Project Progress</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyProgressData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#11141C', borderColor: '#334155', borderRadius: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="progress"
                  stroke="#8B5CF6"
                  fill="#8B5CF6"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">Project Status Distribution</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={projectStatusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {projectStatusData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#2563EB'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#11141C', borderColor: '#334155', borderRadius: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-3 justify-center mt-2">
            {projectStatusData.map((s) => (
              <div key={s.name} className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[s.name] || '#2563EB' }}
                />
                {s.name} ({s.value})
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-[#151922] border border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">Team Workload Overview</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamWorkloadData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#11141C', borderColor: '#334155', borderRadius: 12 }}
                />
                <Bar dataKey="active" name="Active Tasks" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Deadlines */}
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">Upcoming Deadlines</h2>
          <div className="space-y-3">
            {upcomingDeadlines.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#090B10]/60 border border-white/5"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-medium text-[#F8FAFC] truncate">{t.title}</div>
                  <div className="text-[11px] text-[#94A3B8]">{t.task_code}</div>
                </div>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-lg shrink-0 ${
                    t.due_date < todayStr
                      ? 'bg-[#EF4444]/15 text-[#EF4444]'
                      : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                  }`}
                >
                  {t.due_date}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recently Assigned Tasks */}
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">Recently Assigned Tasks</h2>
          <div className="space-y-3">
            {recentTasks.map((t) => {
              const assignee = employees.find((e) => e.id === t.assigned_to);
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#090B10]/60 border border-white/5"
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-xs font-medium text-[#F8FAFC] truncate">{t.title}</div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {assignee?.full_name || 'Unassigned'}
                    </div>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded-lg bg-[#2563EB]/15 text-[#2563EB] shrink-0">
                    {t.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F8FAFC] mb-4">Recent Activities</h2>
          <div className="space-y-3">
            {activityLogs.slice(0, 5).map((act) => {
              const actor = employees.find((e) => e.id === act.actor_id);
              return (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-[#090B10]/60 border border-white/5"
                >
                  <div className="text-xs font-medium text-[#F8FAFC]">
                    {actor?.full_name || 'System'} • {act.action}
                  </div>
                  <div className="text-[11px] text-[#94A3B8] mt-0.5">{act.details}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
