import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/mamacare-logo.png';
import heroImage from '../assets/opening-image.jpg';

const SPLASH_DURATION_MS = 3000;

export default function SplashPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      const token = localStorage.getItem('mamacare_token');
      const rawUser = localStorage.getItem('mamacare_user');

      if (!token || !rawUser) {
        navigate('/login', { replace: true });
        return;
      }

      try {
        const user = JSON.parse(rawUser);
        switch (user.role) {
          case 'MOTHER':
            navigate('/patient/dashboard', { replace: true });
            break;
          case 'HEALTH_WORKER':
            navigate('/doctor/dashboard', { replace: true });
            break;
          case 'FACILITY_ADMIN':
            navigate('/facility', { replace: true });
            break;
          case 'ADMIN':
            navigate('/admin', { replace: true });
            break;
          default:
            navigate('/login', { replace: true });
        }
      } catch {
        navigate('/login', { replace: true });
      }
    }, SPLASH_DURATION_MS);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-white relative overflow-hidden">
      {/* Full-bleed hero image */}
      <img
        src={heroImage}
        alt="Healthcare worker checking a pregnant mother"
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Subtle dark overlay for logo legibility */}
      <div className="absolute inset-0 bg-gradient-to-br from-black/10 via-transparent to-transparent" />

      {/* Logo — top-left */}
      <div className="absolute top-4 left-4 md:top-6 md:left-6 z-10">
        <div className="bg-white/95 backdrop-blur rounded-lg px-3 py-2 shadow-md">
          <img
            src={logo}
            alt="MamaCare+"
            className="h-8 md:h-10 w-auto object-contain"
          />
        </div>
      </div>

      {/* Bottom-center loader */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3 bg-white/90 backdrop-blur px-4 py-2 rounded-full shadow-md">
        <span className="w-2 h-2 bg-[#00765d] rounded-full animate-pulse" />
        <span className="w-2 h-2 bg-[#00765d] rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
        <span className="w-2 h-2 bg-[#00765d] rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
        <span className="text-xs font-medium text-gray-700 ml-1">Getting ready...</span>
      </div>
    </div>
  );
}