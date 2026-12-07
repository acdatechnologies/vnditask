import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { canAccessRoute, getDefaultRouteForRole, NavRoute } from '../../lib/rbac';

export function ProtectedRoute({ requiredRoute }: { requiredRoute?: NavRoute }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090B10] flex items-center justify-center text-[#94A3B8] text-sm">
        Loading VND...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRoute && !canAccessRoute(user.role, requiredRoute)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}
