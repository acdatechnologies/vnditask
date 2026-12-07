import { RoleName } from '../types';

export type NavRoute =
  | '/dashboard'
  | '/my-tasks'
  | '/projects'
  | '/employees'
  | '/time-tracking'
  | '/reports'
  | '/notifications'
  | '/administration'
  | '/settings';

const ROLE_ROUTE_ACCESS: Record<RoleName, NavRoute[]> = {
  'Super Admin': [
    '/dashboard',
    '/my-tasks',
    '/projects',
    '/employees',
    '/time-tracking',
    '/reports',
    '/notifications',
    '/administration',
    '/settings',
  ],
  Admin: [
    '/dashboard',
    '/my-tasks',
    '/projects',
    '/employees',
    '/time-tracking',
    '/reports',
    '/notifications',
    '/administration',
    '/settings',
  ],
  'Project Manager': [
    '/dashboard',
    '/my-tasks',
    '/projects',
    '/employees',
    '/time-tracking',
    '/reports',
    '/notifications',
    '/settings',
  ],
  'Team Leader': [
    '/dashboard',
    '/my-tasks',
    '/projects',
    '/employees',
    '/time-tracking',
    '/reports',
    '/notifications',
    '/settings',
  ],
  Developer: [
    '/dashboard',
    '/my-tasks',
    '/projects',
    '/time-tracking',
    '/notifications',
    '/settings',
  ],
  'QA Tester': [
    '/dashboard',
    '/my-tasks',
    '/projects',
    '/time-tracking',
    '/notifications',
    '/settings',
  ],
};

export function canAccessRoute(role: RoleName, route: NavRoute): boolean {
  return ROLE_ROUTE_ACCESS[role]?.includes(route) ?? false;
}

export function canManageProjects(role: RoleName): boolean {
  return ['Super Admin', 'Admin', 'Project Manager'].includes(role);
}

export function canManageEmployees(role: RoleName): boolean {
  return ['Super Admin', 'Admin'].includes(role);
}

export function canManageTasks(role: RoleName): boolean {
  return ['Super Admin', 'Admin'].includes(role);
}

export function canAccessAdmin(role: RoleName): boolean {
  return ['Super Admin', 'Admin'].includes(role);
}

export function getDefaultRouteForRole(role: RoleName): NavRoute {
  if (role === 'Developer' || role === 'QA Tester') {
    return '/my-tasks';
  }
  return '/dashboard';
}
