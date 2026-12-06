import { Navigate, Outlet } from 'react-router-dom';

interface ProtectedRouteProps {
  allowedRoles?: string[];
}

export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const token = localStorage.getItem('mamacare_token');
  const userString = localStorage.getItem('mamacare_user');
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  let userRole = '';
  try {
    if (userString) userRole = JSON.parse(userString).role;
  } catch (e) {}

  // If roles are specified and the user's role isn't in the list, redirect them
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    // If admin tries to access provider routes, send to /admin. If provider tries admin routes, send to /overview.
    return <Navigate to={userRole === 'ADMIN' ? '/admin' : '/overview'} replace />;
  }

  return <Outlet />;
}