export type RoleName =
  | 'Super Admin'
  | 'Admin'
  | 'Project Manager'
  | 'Team Leader'
  | 'Developer'
  | 'QA Tester';

export type DepartmentName =
  | 'Development'
  | 'Design'
  | 'Digital Marketing'
  | 'Testing / QA'
  | 'Management'
  | 'Administration';

export type TaskStatus =
  | 'To Do'
  | 'In Progress'
  | 'Completed'
  | 'On Hold';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type ProjectStatus =
  | 'Planning'
  | 'Active'
  | 'On Hold'
  | 'Completed'
  | 'Cancelled';

export interface Profile {
  id: string;
  employee_code: string;
  full_name: string;
  email: string;
  phone?: string;
  avatar_url?: string;
  department: DepartmentName;
  designation: string;
  role: RoleName;
  joining_date: string;
  status: 'Active' | 'Inactive';
  password?: string;
}

export interface Project {
  id: string;
  project_code: string;
  name: string;
  client_name: string;
  description: string;
  manager_id: string;
  member_ids: string[];
  start_date: string;
  deadline: string;
  budget?: number;
  priority: TaskPriority;
  status: ProjectStatus;
  progress_percentage: number;
}

export interface Task {
  id: string;
  task_code: string;
  title: string;
  description: string;
  project_id: string;
  assigned_to: string;
  priority: TaskPriority;
  status: TaskStatus;
  start_date: string;
  due_date: string;
  estimated_hours: number;
  actual_hours: number;
}

export interface NotificationItem {
  id: string;
  recipient_id: string;
  type:
    | 'New Task Assigned'
    | 'Task Deadline Reminder'
    | 'Task Status Updated'
    | 'New Project Assigned'
    | 'Project Deadline Reminder'
    | 'Task Approved'
    | 'Task Rejected'
    | 'New Comment'
    | 'Employee Updates';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}
