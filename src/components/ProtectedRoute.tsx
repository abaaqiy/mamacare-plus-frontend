import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles: string[];
}) {
  const token = localStorage.getItem('mamacare_token');
  const userString = localStorage.getItem('mamacare_user');

  if (!token || !userString) {
    return <Navigate to="/login" replace />;
  }

  let user: { role?: string } = {};
  try {
    user = JSON.parse(userString);
  } catch {
    return <Navigate to="/login" replace />;
  }

  if (!user?.role || !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}