import { Navigate, useLocation } from 'react-router-dom';

type ProtectedRouteProps = {
  children: React.ReactNode;
  allowedRoles: string[];
  allowIncompleteOnboarding?: boolean;
};

export default function ProtectedRoute({
  children,
  allowedRoles,
  allowIncompleteOnboarding = false,
}: ProtectedRouteProps) {
  const location = useLocation();
  const token = localStorage.getItem('mamacare_token');
  const userString = localStorage.getItem('mamacare_user');

  if (!token || !userString) {
    return <Navigate to="/login" replace />;
  }

  let user: { role?: string; onboardingComplete?: boolean } = {};
  try {
    user = JSON.parse(userString);
  } catch {
    return <Navigate to="/login" replace />;
  }

  if (!user?.role || !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  // If a mother hasn't completed onboarding, force them to onboarding
  // unless this route explicitly allows incomplete onboarding (e.g. onboarding steps themselves).
  if (
    user.role === 'MOTHER' &&
    user.onboardingComplete === false &&
    !allowIncompleteOnboarding &&
    location.pathname.startsWith('/patient') &&
    !location.pathname.startsWith('/patient/onboarding')
  ) {
    return <Navigate to="/patient/onboarding" replace />;
  }

  return <>{children}</>;
}