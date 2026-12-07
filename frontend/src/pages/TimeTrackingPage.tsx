import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, Square, Clock } from 'lucide-react';
import { TimeLog, useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import AsyncDropdown from '../components/ui/AsyncDropdown';

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export default function TimeTrackingPage() {
  const { timeLogs, setTimeLogs, projects, tasks, employees } = useData();
  const { user } = useAuth();

  const [selectedTaskId, setSelectedTaskId] = useState(tasks[0]?.id || '');
  const [notes, setNotes] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());

  const activeTimer = useMemo(
    () =>
      timeLogs.find(
        (l) => l.employee_id === user?.id && (l.status === 'running' || l.status === 'paused')
      ) || null,
    [timeLogs, user]
  );

  useEffect(() => {
    if (!activeTimer || activeTimer.status !== 'running') return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activeTimer]);

  const activeElapsedSeconds = useMemo(() => {
    if (!activeTimer) return 0;
    const startMs = new Date(activeTimer.start_time).getTime();
    const endPointMs =
      activeTimer.status === 'paused' && activeTimer.last_paused_at
        ? new Date(activeTimer.last_paused_at).getTime()
        : nowMs;
    const raw = Math.floor((endPointMs - startMs) / 1000) - activeTimer.paused_duration_seconds;
    return Math.max(0, raw);
  }, [activeTimer, nowMs]);

  function handleStart() {
    if (!user || activeTimer) return;
    const task = tasks.find((t) => t.id === selectedTaskId);
    if (!task) return;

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
      notes: notes.trim() || undefined,
    };
    setTimeLogs((prev) => [newLog, ...prev]);
    setNotes('');
  }

  function handlePause() {
    if (!activeTimer || activeTimer.status !== 'running') return;
    setTimeLogs((prev) =>
      prev.map((l) =>
        l.id === activeTimer.id
          ? { ...l, status: 'paused', last_paused_at: new Date().toISOString() }
          : l
      )
    );
  }

  function handleResume() {
    if (!activeTimer || activeTimer.status !== 'paused' || !activeTimer.last_paused_at) return;
    const pausedDelta = Math.floor(
      (Date.now() - new Date(activeTimer.last_paused_at).getTime()) / 1000
    );
    setTimeLogs((prev) =>
      prev.map((l) =>
        l.id === activeTimer.id
          ? {
              ...l,
              status: 'running',
              paused_duration_seconds: l.paused_duration_seconds + Math.max(0, pausedDelta),
              last_paused_at: null,
            }
          : l
      )
    );
  }

  function handleStop() {
    if (!activeTimer) return;
    const finalSeconds = activeElapsedSeconds;
    setTimeLogs((prev) =>
      prev.map((l) =>
        l.id === activeTimer.id
          ? {
              ...l,
              status: 'completed',
              end_time: new Date().toISOString(),
              total_duration_seconds: finalSeconds,
            }
          : l
      )
    );
  }

  const completedLogs = useMemo(
    () => timeLogs.filter((l) => l.status === 'completed'),
    [timeLogs]
  );

  const todaySeconds = useMemo(
    () =>
      completedLogs
        .filter((l) => l.log_date === '2026-12-06')
        .reduce((a, b) => a + b.total_duration_seconds, 0),
    [completedLogs]
  );
  const totalSeconds = useMemo(
    () => completedLogs.reduce((a, b) => a + b.total_duration_seconds, 0),
    [completedLogs]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Time Tracking</h1>
        <p className="text-sm text-[#94A3B8]">
          Track task-wise working hours with live timestamp timers and timesheets.
        </p>
      </div>

      {/* Live Timer Bar */}
      <div className="bg-[#151922] border border-white/10 rounded-2xl p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="flex-1">
            <AsyncDropdown
              disabled={Boolean(activeTimer)}
              value={activeTimer ? activeTimer.task_id : selectedTaskId}
              onChange={setSelectedTaskId}
              options={tasks.map((t) => ({
                value: t.id,
                label: `${t.task_code} — ${t.title}`,
              }))}
              placeholder="Select a task..."
              searchPlaceholder="Search tasks..."
            />
          </div>

          {!activeTimer && (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What are you working on?"
              className="bg-[#090B10] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] flex-1"
            />
          )}
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-4">
          <div className="font-mono text-2xl font-bold text-[#F8FAFC] tracking-wider">
            {formatDuration(activeElapsedSeconds)}
          </div>

          {!activeTimer ? (
            <button
              onClick={handleStart}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22C55E] hover:bg-green-600 text-white text-sm font-medium cursor-pointer"
            >
              <Play className="w-4 h-4" /> Start
            </button>
          ) : (
            <div className="flex items-center gap-2">
              {activeTimer.status === 'running' ? (
                <button
                  onClick={handlePause}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F59E0B] text-white text-sm font-medium cursor-pointer"
                >
                  <Pause className="w-4 h-4" /> Pause
                </button>
              ) : (
                <button
                  onClick={handleResume}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-medium cursor-pointer"
                >
                  <Play className="w-4 h-4" /> Resume
                </button>
              )}
              <button
                onClick={handleStop}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EF4444] text-white text-sm font-medium cursor-pointer"
              >
                <Square className="w-4 h-4" /> Stop
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Summaries */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <div className="text-xs text-[#94A3B8] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#2563EB]" /> Daily Working Hours
          </div>
          <div className="text-2xl font-bold text-[#F8FAFC] mt-2">
            {(todaySeconds / 3600).toFixed(2)}h
          </div>
        </div>
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <div className="text-xs text-[#94A3B8] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#8B5CF6]" /> Weekly Working Hours
          </div>
          <div className="text-2xl font-bold text-[#F8FAFC] mt-2">
            {(totalSeconds / 3600).toFixed(2)}h
          </div>
        </div>
        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5">
          <div className="text-xs text-[#94A3B8] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#22C55E]" /> Monthly Working Hours
          </div>
          <div className="text-2xl font-bold text-[#F8FAFC] mt-2">
            {(totalSeconds / 3600).toFixed(2)}h
          </div>
        </div>
      </div>

      {/* Time Logs Table */}
      <div className="bg-[#151922] border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#11141C] text-[#94A3B8] border-b border-white/10">
              <tr>
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Project</th>
                <th className="px-4 py-3 font-medium">Task</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Duration</th>
                <th className="px-4 py-3 font-medium">Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {completedLogs.map((log) => {
                const emp = employees.find((e) => e.id === log.employee_id);
                const proj = projects.find((p) => p.id === log.project_id);
                const task = tasks.find((t) => t.id === log.task_id);
                return (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-[#F8FAFC] font-medium">
                      {emp?.full_name || 'Employee'}
                    </td>
                    <td className="px-4 py-3 text-[#94A3B8]">{proj?.name || 'Project'}</td>
                    <td className="px-4 py-3 text-[#F8FAFC]">{task?.title || 'Task'}</td>
                    <td className="px-4 py-3 text-[#94A3B8]">{log.log_date}</td>
                    <td className="px-4 py-3 font-mono text-[#22C55E]">
                      {formatDuration(log.total_duration_seconds)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md bg-white/5 text-[#94A3B8]">
                        {log.is_manual ? 'Manual' : 'Timer'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
