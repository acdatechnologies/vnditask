import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest, isApiConfigured } from '../lib/api';
import { useAuth } from './AuthContext';
import { NotificationItem, Profile, Project, Task } from '../types';

export interface TimeLog {
  id: string;
  employee_id: string;
  project_id: string;
  task_id: string;
  start_time: string;
  end_time: string | null;
  paused_duration_seconds: number;
  last_paused_at: string | null;
  status: 'running' | 'paused' | 'completed';
  total_duration_seconds: number;
  log_date: string;
  is_manual: boolean;
  notes?: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string;
  action: string;
  entity_type: string;
  details: string;
  created_at: string;
}

interface DataContextValue {
  employees: Profile[];
  projects: Project[];
  tasks: Task[];
  timeLogs: TimeLog[];
  notifications: NotificationItem[];
  activityLogs: ActivityLog[];
  setEmployees: React.Dispatch<React.SetStateAction<Profile[]>>;
  setProjects: React.Dispatch<React.SetStateAction<Project[]>>;
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  setTimeLogs: React.Dispatch<React.SetStateAction<TimeLog[]>>;
  setNotifications: React.Dispatch<React.SetStateAction<NotificationItem[]>>;
  setActivityLogs: React.Dispatch<React.SetStateAction<ActivityLog[]>>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user, isDemoMode } = useAuth();
  const [employees, setEmployeesState] = useState<Profile[]>([]);
  const [projects, setProjectsState] = useState<Project[]>([]);
  const [tasks, setTasksState] = useState<Task[]>([]);
  const [timeLogs, setTimeLogsState] = useState<TimeLog[]>([]);
  const [notifications, setNotificationsState] = useState<NotificationItem[]>([]);
  const [activityLogs, setActivityLogsState] = useState<ActivityLog[]>([]);

  const employeesRef = useRef<Profile[]>([]);
  const projectsRef = useRef<Project[]>([]);
  const tasksRef = useRef<Task[]>([]);
  const timeLogsRef = useRef<TimeLog[]>([]);
  const notificationsRef = useRef<NotificationItem[]>([]);
  const activityLogsRef = useRef<ActivityLog[]>([]);

  useEffect(() => {
    if (isDemoMode || !isApiConfigured || !user) {
      if (!user) {
        employeesRef.current = [];
        projectsRef.current = [];
        tasksRef.current = [];
        timeLogsRef.current = [];
        notificationsRef.current = [];
        activityLogsRef.current = [];
        setEmployeesState([]);
        setProjectsState([]);
        setTasksState([]);
        setTimeLogsState([]);
        setNotificationsState([]);
        setActivityLogsState([]);
      }
      return;
    }

    let cancelled = false;
    function fetchAll() {
      Promise.all([
        apiRequest<Profile[]>('/employees'),
        apiRequest<Project[]>('/projects'),
        apiRequest<Task[]>('/tasks'),
        apiRequest<TimeLog[]>('/time-logs'),
        apiRequest<NotificationItem[]>('/notifications'),
        apiRequest<ActivityLog[]>('/activity-logs'),
      ])
        .then(([emps, projs, tsks, logs, notifs, acts]) => {
          if (cancelled) return;
          employeesRef.current = emps;
          projectsRef.current = projs;
          tasksRef.current = tsks;
          timeLogsRef.current = logs;
          notificationsRef.current = notifs;
          activityLogsRef.current = acts;
          setEmployeesState(emps);
          setProjectsState(projs);
          setTasksState(tsks);
          setTimeLogsState(logs);
          setNotificationsState(notifs);
          setActivityLogsState(acts);
        })
        .catch((err) => {
          console.error('Failed to load data from backend API:', err);
        });
    }

    fetchAll();
    window.addEventListener('focus', fetchAll);

    return () => {
      cancelled = true;
      window.removeEventListener('focus', fetchAll);
    };
  }, [isDemoMode, user]);

  /**
   * Wraps a React state setter to persist added, updated, and deleted items
   * to the corresponding REST endpoint when API mode is active.
   */
  const createSyncedSetter = useCallback(
    <T extends { id: string }>(
      endpoint: string,
      stateRef: React.MutableRefObject<T[]>,
      rawSetter: React.Dispatch<React.SetStateAction<T[]>>
    ): React.Dispatch<React.SetStateAction<T[]>> => {
      return (action) => {
        const prev = stateRef.current;
        const next = typeof action === 'function' ? action(prev) : action;
        stateRef.current = next;
        rawSetter(next);

        if (!isDemoMode && isApiConfigured && user) {
          const prevMap = new Map(prev.map((item) => [item.id, item]));
          const nextMap = new Map(next.map((item) => [item.id, item]));

          for (const item of next) {
            const old = prevMap.get(item.id);
            if (!old) {
              const tempId = item.id;
              apiRequest<T>(endpoint, { method: 'POST', body: JSON.stringify(item) })
                .then((created) => {
                  rawSetter((curr) => {
                    const updated = curr.map((c) => (c.id === tempId ? created : c));
                    stateRef.current = updated;
                    return updated;
                  });
                })
                .catch((err) => {
                  console.error(`POST ${endpoint} failed:`, err);
                  rawSetter((curr) => {
                    const filtered = curr.filter((c) => c.id !== tempId);
                    stateRef.current = filtered;
                    return filtered;
                  });
                });
            } else if (JSON.stringify(old) !== JSON.stringify(item)) {
              apiRequest<T>(`${endpoint}/${item.id}`, {
                method: 'PATCH',
                body: JSON.stringify(item),
              }).catch((err) => console.error(`PATCH ${endpoint}/${item.id} failed:`, err));
            }
          }

          for (const old of prev) {
            if (!nextMap.has(old.id)) {
              apiRequest(`${endpoint}/${old.id}`, { method: 'DELETE' }).catch((err) =>
                console.error(`DELETE ${endpoint}/${old.id} failed:`, err)
              );
            }
          }
        }
      };
    },
    [isDemoMode, user]
  );

  const setEmployees = createSyncedSetter<Profile>('/employees', employeesRef, setEmployeesState);
  const setProjects = createSyncedSetter<Project>('/projects', projectsRef, setProjectsState);
  const setTasks = createSyncedSetter<Task>('/tasks', tasksRef, setTasksState);
  const setTimeLogs = createSyncedSetter<TimeLog>('/time-logs', timeLogsRef, setTimeLogsState);
  const setNotifications = createSyncedSetter<NotificationItem>('/notifications', notificationsRef, setNotificationsState);
  const setActivityLogs = createSyncedSetter<ActivityLog>('/activity-logs', activityLogsRef, setActivityLogsState);

  return (
    <DataContext.Provider
      value={{
        employees,
        projects,
        tasks,
        timeLogs,
        notifications,
        activityLogs,
        setEmployees,
        setProjects,
        setTasks,
        setTimeLogs,
        setNotifications,
        setActivityLogs,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
