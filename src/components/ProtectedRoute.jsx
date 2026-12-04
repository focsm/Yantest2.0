import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';

/** Client-side routing guard for UX only. Every API call is authorised on the server. */
export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (user.Account_Status === 'Pending' && role !== 'pending') return <Navigate to="/register" replace />;
  if (role === 'admin' && user.Role !== 'Admin') return <Navigate to="/dashboard" replace />;
  if (role === 'participant' && user.Role !== 'Participant') return <Navigate to="/admin" replace />;
  return children;
}
