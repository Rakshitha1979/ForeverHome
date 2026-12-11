import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protects routes that require authentication and (optionally) specific roles.
 * - Redirects to /login if no token/user is present.
 * - Redirects to the user's own dashboard if their role is not permitted.
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user, getDashboardPath } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return children;
}
