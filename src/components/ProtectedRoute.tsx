import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles: string[] }) {
  const token = localStorage.getItem('mamacare_token');
  const userString = localStorage.getItem('mamacare_user');
  
  if (!token || !userString) {
    return <Navigate to="/" replace />;
  }

  const user = JSON.parse(userString);
  
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}