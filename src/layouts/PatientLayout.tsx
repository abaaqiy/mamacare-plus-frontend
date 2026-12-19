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

export default function PatientLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Auto-logout after 5 minutes of inactivity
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

  const navItems = [
    { name: 'Overview', path: '/patient/dashboard', icon: <LayoutDashboard size={18} /> },
    { name: 'Book Appointment', path: '/patient/book', icon: <Search size={18} /> },
    { name: 'Messages', path: '/patient/messages', icon: <MessageSquare size={18} /> },
    { name: 'Health Records', path: '/patient/records', icon: <FileText size={18} /> },
    { name: 'My Profile', path: '/patient/profile', icon: <User size={18} /> },
  ];

  const handleLogout = () => {
    disconnectSocket();
    localStorage.removeItem('mamacare_token');
    localStorage.removeItem('mamacare_user');
    navigate('/login');
  };

  const displayName = user.fullName || 'Patient';
  const initial = displayName.charAt(0).toUpperCase() || 'P';

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F6]">
      <header className="bg-white px-4 md:px-8 py-4 flex items-center justify-between sticky top-0 z-40 border-b border-gray-100 shadow-sm">
        <div className="flex items-center gap-6">
          <button
            className="md:hidden p-2 text-gray-600"
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <Menu size={24} />
          </button>
          <img src={logo} alt="MamaCare+" className="h-10 object-contain" />

          <nav className="hidden md:flex items-center bg-[#f5f5f5] rounded-full p-1.5">
            {navItems.map((item) => {
              const isActive = location.pathname.includes(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                    isActive
                      ? 'bg-[#00765d] text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  {item.icon} {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-gray-900">{displayName}</p>
            <p className="text-[11px] text-gray-500 uppercase tracking-wide">Patient</p>
          </div>
          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
            {initial}
          </div>
          <button
            onClick={handleLogout}
            className="p-2 text-gray-400 hover:text-red-600 transition-colors ml-2"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-8">
        <Outlet />
      </main>

      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsMobileMenuOpen(false)}
          ></div>
          <div className="relative w-64 bg-white h-full shadow-2xl flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <img src={logo} alt="MamaCare+" className="h-8" />
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-gray-500"
              >
                <X size={24} />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                    location.pathname.includes(item.path)
                      ? 'bg-[#00765d] text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {item.icon} {item.name}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}