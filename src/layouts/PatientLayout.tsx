import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarPlus,
  MessageSquare,
  FileText,
  User,
  Menu,
  X,
  Headphones,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';

const NAV_ITEMS = [
  { to: '/patient/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/patient/book', label: 'Book appointment', icon: CalendarPlus },
  { to: '/patient/messages', label: 'Messages', icon: MessageSquare },
  { to: '/patient/records', label: 'Health records', icon: FileText },
  { to: '/patient/profile', label: 'My profile', icon: User },
];

function getBreadcrumbLabel(pathname: string): string {
  if (pathname === '/patient' || pathname.startsWith('/patient/dashboard')) return 'Overview';
  if (pathname.startsWith('/patient/book')) return 'Book appointment';
  if (pathname.startsWith('/patient/booking-confirmed')) return 'Booking confirmed';
  if (pathname.startsWith('/patient/messages')) return 'Messages';
  if (pathname.startsWith('/patient/records')) return 'Health records';
  if (pathname.startsWith('/patient/profile')) return 'My profile';
  return 'Overview';
}

export default function PatientLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [user, setUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_user') || '{}');
    } catch {
      return {};
    }
  });

  // Keep user state synced with profile/onboarding updates
  useEffect(() => {
    const refresh = () => {
      try {
        const cached = JSON.parse(localStorage.getItem('mamacare_user') || '{}');
        const onboardingRaw = localStorage.getItem('mamacare_onboarding_data');
        const onboarding = onboardingRaw ? JSON.parse(onboardingRaw) : {};
        setUser({ ...cached, ...onboarding });
      } catch {
        // ignore
      }
    };
    window.addEventListener('mamacare:user-updated', refresh);
    return () => window.removeEventListener('mamacare:user-updated', refresh);
  }, []);

  // Close mobile menu whenever route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('mamacare_token');
    localStorage.removeItem('mamacare_user');
    toast.success('Logged out successfully.');
    navigate('/login', { replace: true });
  };

  // Dynamic breadcrumb based on current URL
  const activeLabel = getBreadcrumbLabel(location.pathname);

  const fullName: string = user?.fullName || 'Patient';
  const initials =
    fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n: string) => n[0]?.toUpperCase())
      .join('') || 'P';

  const facilityName =
    typeof user?.facility === 'object' && user?.facility !== null
      ? user.facility.name
      : null;

  const supportSubtitle =
    facilityName ||
    [user?.city, user?.state].filter(Boolean).join(', ') ||
    (user?.maternalStatus ? user.maternalStatus : 'Your care workspace');

  const supportWhatsAppNumber = import.meta.env.VITE_SUPPORT_WHATSAPP || '';

  const handleSupportClick = () => {
    if (supportWhatsAppNumber) {
      const text = encodeURIComponent(
        `Hello MamaCare+ support, I need help with my account (${user?.email || 'patient'}).`
      );
      window.open(
        `https://wa.me/${supportWhatsAppNumber}?text=${text}`,
        '_blank',
        'noopener,noreferrer'
      );
    } else {
      navigate('/patient/messages');
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E6F4F1]">
      {/* Logo + Portal label */}
      <div className="px-5 pt-6 pb-4">
        <img src={logo} alt="MamaCare+" className="h-10 w-auto object-contain" />
        <p className="mt-2 text-[10px] font-bold tracking-widest text-gray-400 uppercase">
          Patient portal
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[#E6F4F1] text-[#006D5B] font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-[#004D40]'
              }`
            }
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Support Card */}
      <div className="px-3 pt-3">
        <div className="bg-[#FFF7F0] border border-[#F3E2D3] rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <Headphones size={15} className="text-[#E29A6A] shrink-0" />
            <p className="text-sm font-bold text-gray-900">MamaCare+ support</p>
          </div>
          <p className="text-xs text-gray-500 mb-3 break-words">{supportSubtitle}</p>

          <button
            type="button"
            onClick={handleSupportClick}
            className="w-full inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#FFF7F0] border border-[#E29A6A]/50 text-[#004D40] text-xs font-semibold py-2 px-3 rounded-lg transition-all"
          >
            {supportWhatsAppNumber ? (
              <>
                Chat on WhatsApp <ExternalLink size={12} />
              </>
            ) : (
              <>
                Message care team <MessageSquare size={12} />
              </>
            )}
          </button>
        </div>
      </div>

      {/* RESTORED LOGOUT BUTTON */}
      <div className="p-3 border-t border-[#E6F4F1] mt-3">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-all"
        >
          <LogOut size={17} />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7FAF9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-50 shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 p-1 z-10"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Breadcrumb Bar */}
        <header className="sticky top-0 z-10 bg-white border-b border-[#E6F4F1] px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden text-gray-600 hover:text-gray-900 p-1"
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <nav className="flex items-center gap-2 text-sm">
              <span className="text-gray-400">Patient portal</span>
              <span className="text-gray-300">/</span>
              <span className="font-semibold text-gray-900">{activeLabel}</span>
            </nav>
          </div>

          {/* User Pill */}
          <button
            type="button"
            onClick={() => navigate('/patient/profile')}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full hover:bg-[#E6F4F1]/60 transition-all"
            title={fullName}
          >
            <span className="w-9 h-9 rounded-full bg-[#006D5B] text-white text-xs font-bold flex items-center justify-center">
              {initials}
            </span>
            <span className="hidden sm:block text-sm font-medium text-[#004D40] max-w-[140px] truncate">
              {fullName.split(' ')[0]}
            </span>
          </button>
        </header>

        {/* Page Content */}
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}