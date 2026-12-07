import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getAuthToken, isApiConfigured, setAuthToken } from '../lib/api';
import { Profile, RoleName } from '../types';

interface AuthContextValue {
  user: Profile | null;
  loading: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  switchDemoRole: (role: RoleName) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_USERS: Record<RoleName, Profile> = {
  'Super Admin': {
    id: 'emp-1',
    employee_code: 'VND-001',
    full_name: 'Arjun Karthik',
    email: 'arjun@vnd.io',
    phone: '+91 98765 43210',
    department: 'Administration',
    designation: 'Chief Technology Officer',
    role: 'Super Admin',
    joining_date: '2022-01-15',
    status: 'Active',
  },
  Admin: {
    id: 'emp-2',
    employee_code: 'VND-002',
    full_name: 'Priya Nair',
    email: 'priya@vnd.io',
    phone: '+91 98765 43211',
    department: 'Administration',
    designation: 'Operations & HR Admin',
    role: 'Admin',
    joining_date: '2022-03-10',
    status: 'Active',
  },
  'Project Manager': {
    id: 'emp-3',
    employee_code: 'VND-003',
    full_name: 'Vikram Menon',
    email: 'vikram@vnd.io',
    phone: '+91 98765 43212',
    department: 'Management',
    designation: 'Senior Project Manager',
    role: 'Project Manager',
    joining_date: '2022-06-01',
    status: 'Active',
  },
  'Team Leader': {
    id: 'emp-4',
    employee_code: 'VND-004',
    full_name: 'Sneha Reddy',
    email: 'sneha@vnd.io',
    phone: '+91 98765 43213',
    department: 'Development',
    designation: 'Tech Lead',
    role: 'Team Leader',
    joining_date: '2023-01-20',
    status: 'Active',
  },
  Developer: {
    id: 'emp-5',
    employee_code: 'VND-005',
    full_name: 'Rahul Sharma',
    email: 'rahul@vnd.io',
    phone: '+91 98765 43214',
    department: 'Development',
    designation: 'Full-Stack Developer',
    role: 'Developer',
    joining_date: '2023-05-12',
    status: 'Active',
  },
  'QA Tester': {
    id: 'emp-6',
    employee_code: 'VND-006',
    full_name: 'Divya Krishnan',
    email: 'divya@vnd.io',
    phone: '+91 98765 43215',
    department: 'Testing / QA',
    designation: 'Senior QA Engineer',
    role: 'QA Tester',
    joining_date: '2023-08-01',
    status: 'Active',
  },
};

const DEMO_STORAGE_KEY = 'vnd_demo_user_role';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const isDemoMode = !isApiConfigured;

  useEffect(() => {
    if (isDemoMode) {
      const savedRole = localStorage.getItem(DEMO_STORAGE_KEY) as RoleName | null;
      if (savedRole && DEMO_USERS[savedRole]) {
        setUser(DEMO_USERS[savedRole]);
      }
      setLoading(false);
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    apiRequest<{ user: Profile }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        setAuthToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [isDemoMode]);

  async function signIn(email: string, password: string) {
    if (isDemoMode) {
      const matched = Object.values(DEMO_USERS).find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase()
      );
      const targetUser = matched || DEMO_USERS['Super Admin'];
      if (!password || password.length < 4) {
        return { error: 'Password must be at least 4 characters.' };
      }
      localStorage.setItem(DEMO_STORAGE_KEY, targetUser.role);
      setUser(targetUser);
      return { error: null };
    }

    try {
      const res = await apiRequest<{ token: string; user: Profile }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Login failed.' };
    }
  }

  async function signOut() {
    if (isDemoMode) {
      localStorage.removeItem(DEMO_STORAGE_KEY);
      setUser(null);
      return;
    }
    setAuthToken(null);
    setUser(null);
  }

  async function resetPassword(email: string) {
    if (isDemoMode) {
      return { error: null };
    }
    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Request failed.' };
    }
  }

  function switchDemoRole(role: RoleName) {
    if (!isDemoMode) return;
    localStorage.setItem(DEMO_STORAGE_KEY, role);
    setUser(DEMO_USERS[role]);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode,
        signIn,
        signOut,
        resetPassword,
        switchDemoRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
