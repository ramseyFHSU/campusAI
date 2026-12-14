import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Loader from '../common/Loader';

/**
 * Admin pages. This only decides what to show; the API enforces the admin
 * role on every admin request, so hiding the pages is not the security boundary.
 */
export default function AdminRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loader className="page-wrap" label="Checking your session" />;
  if (!user) return <Navigate to="/signin" state={{ from: location }} replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}
