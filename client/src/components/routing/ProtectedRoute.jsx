import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Loader from '../common/Loader';

/** Pages for signed-in users. Visitors are sent to sign in and returned here afterwards. */
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loader className="page-wrap" label="Checking your session" />;
  if (!user) return <Navigate to="/signin" state={{ from: location }} replace />;
  return <Outlet />;
}
