import { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell, LogOut, Search, Calendar, MessageSquare, Activity,
  LayoutDashboard, Menu, X, CheckCircle, Building2, Stethoscope,
  ShieldCheck, Users, Clock, User,
} from 'lucide-react';
import logo from '../assets/mamacare-logo.png';
import { getWorkerAppointments } from '../api/appointments';
import { disconnectSocket } from '../api/socket';
import { useInactivityTimeout } from '../hooks/useInactivityTimeout';

type StoredUser = {
  fullName?: string;
  role?: string;
  professionalRole?: string;
  specialty?: string;
  [key: string]: any;
};

const SEARCHABLE_ROUTES = [
  '/admin', '/admin/facilities', '/admin/workers', '/admin/patients', '/admin/appointments',
  '/facility', '/facility/staff', '/facility/appointments',
  '/doctor/appointments', '/doctor/attendance', '/doctor/follow-up',
];

export default function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  useInactivityTimeout(5 * 60 * 1000);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const searchParams = new URLSearchParams(location.search);
  const currentSearch = searchParams.get('search') || '';

  const [user, setUser] = useState<StoredUser>(() => {
    try {
      const raw = localStorage.getItem('mamacare_user');
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        ...parsed,
        fullName: parsed.fullName || 'User',
        role: parsed.role || 'HEALTH_WORKER',
      };
    } catch {
      return { fullName: 'User', role: 'HEALTH_WORKER' };
    }
  });

  useEffect(() => {
    const syncUser = () => {
      try {
        const raw = localStorage.getItem('mamacare_user');
        const parsed = raw ? JSON.parse(raw) : {};
        setUser({
          ...parsed,
          fullName: parsed.fullName || 'User',
          role: parsed.role || 'HEALTH_WORKER',
        });
      } catch {
        setUser({ fullName: 'User', role: 'HEALTH_WORKER' });
      }
    };
    window.addEventListener('mamacare:user-updated', syncUser);
    window.addEventListener('storage', syncUser);
    return () => {
      window.removeEventListener('mamacare:user-updated', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  const isAdmin = user.role === 'ADMIN';
  const isFacilityAdmin = user.role === 'FACILITY_ADMIN';
  const isWorker = user.role === 'HEALTH_WORKER';

  // Display the exact role for healthcare workers (e.g. DOCTOR)
  const workerRoleLabel = (() => {
    const rawRole = String(user.professionalRole || '').trim();
    if (rawRole) return rawRole.replace(/_/g, ' ').toUpperCase();
    return 'DOCTOR';
  })();

  const roleLabel = isAdmin
    ? 'SYSTEM ADMIN'
    : isFacilityAdmin
    ? 'FACILITY ADMIN'
    : workerRoleLabel;

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const params = new URLSearchParams(location.search);
    if (value) params.set('search', value);
    else params.delete('search');
    navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
  };

  const showSearch =
    !isFacilityAdmin &&
    SEARCHABLE_ROUTES.some(
      (r) => location.pathname === r || location.pathname.startsWith(r + '/')
    );

  const navItems = isAdmin
    ? [
        { name: 'Overview', path: '/admin', icon: <LayoutDashboard size={18} /> },
        { name: 'Facilities', path: '/admin/facilities', icon: <Building2 size={18} /> },
        { name: 'Workers', path: '/admin/workers', icon: <Stethoscope size={18} /> },
        { name: 'Patients', path: '/admin/patients', icon: <Users size={18} /> },
        { name: 'Appointments', path: '/admin/appointments', icon: <Calendar size={18} /> },
      ]
    : isFacilityAdmin
    ? [
        { name: 'Overview', path: '/facility', icon: <LayoutDashboard size={18} /> },
        { name: 'Staff', path: '/facility/staff', icon: <Users size={18} /> },
        { name: 'Appointments', path: '/facility/appointments', icon: <Calendar size={18} /> },
      ]
    : [
        { name: 'Dashboard', path: '/doctor/dashboard', icon: <LayoutDashboard size={18} /> },
        { name: 'Appointments', path: '/doctor/appointments', icon: <Calendar size={18} /> },
        { name: 'Availability', path: '/doctor/availability', icon: <Clock size={18} /> },
        { name: 'Messages', path: '/doctor/messages', icon: <MessageSquare size={18} /> },
        { name: 'Attendance', path: '/doctor/attendance', icon: <Activity size={18} /> },
        { name: 'Follow-up', path: '/doctor/follow-up', icon: <CheckCircle size={18} /> },
        { name: 'Profile', path: '/doctor/profile', icon: <User size={18} /> },
      ];

  useEffect(() => {
    if (isAdmin || isFacilityAdmin) return;
    const fetchNotifications = async () => {
      try {
        const data = await getWorkerAppointments();
        const apts = data.appointments || [];
        const notifs = apts
          .filter((apt: any) => apt.status === 'ASSIGNED')
          .map((apt: any) => ({
            id: apt._id,
            message: `${apt.mother?.fullName || 'A patient'} has been booked with you.`,
          }));
        setNotifications(notifs);
      } catch (error) {
        console.error(error);
      }
    };
    fetchNotifications();
  }, [isAdmin, isFacilityAdmin]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    disconnectSocket();
    localStorage.removeItem('mamacare_token');
    localStorage.removeItem('mamacare_user');
    navigate('/login');
  };

  const displayName = user.fullName || 'User';
  const initial = displayName.charAt(0).toUpperCase() || 'U';

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F6]">
      <header className="bg-white px-4 md:px-8 py-4 flex items-center justify-between sticky top-0 z-40 border-b border-gray-100">
        <div className="flex items-center gap-6">
          <button className="md:hidden p-2 text-gray-600" onClick={() => setIsMobileMenuOpen(true)}>
            <Menu size={24} />
          </button>
          <img src={logo} alt="MamaCare+" className="h-10 object-contain" />
          <nav className="hidden md:flex items-center bg-[#f5f5f5] rounded-full p-1.5">
            {navItems.map((item) => {
              const isActive =
                item.path === '/admin' || item.path === '/doctor/dashboard' || item.path === '/facility'
                  ? location.pathname === item.path
                  : location.pathname.includes(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`px-4 lg:px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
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
          {showSearch && (
            <div className="relative hidden lg:block">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />
              <input
                type="text"
                placeholder={isAdmin ? 'Search system...' : 'Search patients...'}
                value={currentSearch}
                onChange={handleSearchChange}
                className="pl-11 pr-4 py-2.5 bg-[#f5f5f5] border border-transparent rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-[#00765d] focus:bg-white transition-all w-48 xl:w-64"
              />
            </div>
          )}

          {isWorker && (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="w-11 h-11 flex items-center justify-center bg-[#f5f5f5] rounded-full text-gray-600 hover:bg-gray-200 transition-colors relative"
              >
                <Bell size={20} />
                {notifications.length > 0 && (
                  <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                )}
              </button>
              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-gray-200 z-50">
                  <div className="p-4 border-b border-gray-100 font-bold">Notifications</div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-sm text-gray-500">
                        No new notifications
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="p-4 border-b hover:bg-gray-50 text-sm">
                          {n.message}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => isWorker && navigate('/doctor/profile')}
            className={`flex items-center gap-3 border-l pl-4 border-gray-200 ${
              isWorker ? 'cursor-pointer hover:opacity-80 transition-opacity' : 'cursor-default'
            }`}
          >
            <div className="text-right hidden sm:block">
              <div className="flex items-center justify-end gap-1.5">
                <p className="text-sm font-bold text-gray-900">{displayName}</p>
                {isAdmin && <ShieldCheck size={16} className="text-orange-500" />}
              </div>
              <p className="text-[10px] text-gray-500 uppercase tracking-wide">
                {roleLabel}
              </p>
            </div>
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                isAdmin ? 'bg-orange-500' : isFacilityAdmin ? 'bg-blue-600' : 'bg-[#00765d]'
              }`}
            >
              {initial}
            </div>
          </button>

          <button
            onClick={handleLogout}
            className="p-2 text-gray-400 hover:text-red-600 transition-colors ml-2"
            title="Logout"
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
          <div className="absolute inset-0 bg-black/50" onClick={() => setIsMobileMenuOpen(false)}></div>
          <div className="relative w-64 bg-white h-full shadow-2xl flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <img src={logo} alt="MamaCare+" className="h-8" />
              <button onClick={() => setIsMobileMenuOpen(false)} className="text-gray-500">
                <X size={24} />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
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