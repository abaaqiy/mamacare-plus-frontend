import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  MessageSquare,
  LogOut,
  Menu,
  X,
  User,
  FileText,
} from 'lucide-react';
import logo from '../assets/mamacare-logo.png';
import { disconnectSocket } from '../api/socket';
import { useInactivityTimeout } from '../hooks/useInactivityTimeout';

type StoredUser = { fullName?: string; [key: string]: any };

const NAV = [
  { name: 'Overview', path: '/patient/dashboard', icon: <LayoutDashboard size={17} /> },
  { name: 'Book appointment', path: '/patient/book', icon: <Search size={17} /> },
  { name: 'Messages', path: '/patient/messages', icon: <MessageSquare size={17} /> },
  { name: 'Health records', path: '/patient/records', icon: <FileText size={17} /> },
  { name: 'My profile', path: '/patient/profile', icon: <User size={17} /> },
];

export default function PatientLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useInactivityTimeout(5 * 60 * 1000);

  const [user, setUser] = useState<StoredUser>(() => {
    try {
      const raw = localStorage.getItem('mamacare_user');
      return raw ? JSON.parse(raw) : { fullName: 'Patient' };
    } catch {
      return { fullName: 'Patient' };
    }
  });

  useEffect(() => {
    const syncUser = () => {
      try {
        const raw = localStorage.getItem('mamacare_user');
        setUser(raw ? JSON.parse(raw) : { fullName: 'Patient' });
      } catch {
        setUser({ fullName: 'Patient' });
      }
    };
    window.addEventListener('mamacare:user-updated', syncUser);
    window.addEventListener('storage', syncUser);
    return () => {
      window.removeEventListener('mamacare:user-updated', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  const handleLogout = () => {
    disconnectSocket();
    localStorage.removeItem('mamacare_token');
    localStorage.removeItem('mamacare_user');
    navigate('/login');
  };

  const displayName = user.fullName || 'Patient';
  const initial = displayName.charAt(0).toUpperCase() || 'P';

  const activeLabel =
    NAV.find((n) => location.pathname.includes(n.path))?.name ?? 'Overview';

  const SidebarNav = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex-1 px-3 space-y-1">
      <p className="px-3 pt-2 pb-3 text-[10px] font-semibold tracking-wider text-gray-400 uppercase">
        Patient portal
      </p>
      {NAV.map((item) => {
        const isActive = location.pathname.includes(item.path);
        return (
          <Link
            key={item.name}
            to={item.path}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              isActive
                ? 'bg-[#E6F4F1] text-[#00765d]'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            {item.icon}
            {item.name}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F7F6]">
      {/* ============ Desktop sidebar ============ */}
      <aside className="hidden md:flex md:flex-col w-[260px] bg-white border-r border-gray-100">
        <div className="px-6 pt-6 pb-4">
          <img src={logo} alt="MamaCare+" className="h-8 object-contain" />
        </div>
        <SidebarNav />

        {/* Support card */}
        <div className="m-4 p-4 rounded-2xl bg-[#FFF7F0] border border-orange-100">
          <p className="text-xs font-bold text-gray-800">MamaCare+ support</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Your care workspace</p>
        </div>
      </aside>

      {/* ============ Main ============ */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white px-4 md:px-8 py-4 flex items-center justify-between sticky top-0 z-40 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <button
              className="md:hidden p-2 text-gray-600"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={24} />
            </button>

            <div className="flex items-center gap-3 text-sm">
              <span className="text-gray-500">Patient portal</span>
              <span className="text-gray-300">/</span>
              <span className="font-semibold text-gray-900">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-gray-900">{displayName}</p>
              <p className="text-[11px] text-gray-500 uppercase tracking-wide">Patient</p>
            </div>
            <div className="w-10 h-10 bg-[#006D5B] rounded-full flex items-center justify-center text-white font-bold">
              {initial}
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-gray-400 hover:text-red-600 transition-colors ml-1"
              aria-label="Log out"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>

      {/* ============ Mobile drawer ============ */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-64 bg-white h-full shadow-2xl flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <img src={logo} alt="MamaCare+" className="h-8" />
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-gray-500"
                aria-label="Close menu"
              >
                <X size={24} />
              </button>
            </div>
            <SidebarNav onNavigate={() => setIsMobileMenuOpen(false)} />
            <div className="m-4 p-4 rounded-2xl bg-[#FFF7F0] border border-orange-100">
              <p className="text-xs font-bold text-gray-800">MamaCare+ support</p>
              <p className="text-[11px] text-gray-500 mt-0.5">Your care workspace</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}