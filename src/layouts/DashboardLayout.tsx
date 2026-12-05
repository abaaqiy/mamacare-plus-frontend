import { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, MessageSquare, Activity, Search, Bell, LogOut, Shield, CheckCircle2, AlertCircle } from 'lucide-react';
import logo from '../assets/mamacare-logo.png';
import { getWorkerAppointments } from '../api/appointments';

export default function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Notification State
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Safely parse user data
  const userString = localStorage.getItem('mamacare_user');
  let user = { fullName: 'Healthcare Provider', role: 'HEALTH_WORKER' };
  try {
    if (userString) user = JSON.parse(userString);
  } catch (e) {
    console.error("Failed to parse user data");
  }

  // Navigation Links based on Role
  let navItems = [];
  if (user.role === 'ADMIN') {
    navItems = [{ name: 'Admin Setup', path: '/admin', icon: <Shield size={20} /> }];
  } else {
    navItems = [
      { name: 'Overview', path: '/overview', icon: <LayoutDashboard size={20} /> },
      { name: 'Appointments', path: '/appointments', icon: <CalendarDays size={20} /> },
      { name: 'Messages', path: '/messages', icon: <MessageSquare size={20} /> },
      { name: 'Attendance', path: '/attendance', icon: <Activity size={20} /> },
    ];
  }

  // Fetch notifications (Only for Healthcare Workers)
  useEffect(() => {
    const fetchNotifications = async () => {
      if (user.role !== 'HEALTH_WORKER') return;
      try {
        const data = await getWorkerAppointments();
        const apts = data.appointments || [];
        
        // Generate notifications based on appointments
        const notifs = apts
          .filter((apt: any) => apt.status === 'REQUESTED' || (apt.status === 'CONFIRMED' && new Date(apt.scheduledAt) > new Date()))
          .map((apt: any) => {
            if (apt.status === 'REQUESTED') {
              return { id: apt._id, title: 'New Appointment Request', message: `${apt.mother?.fullName} requested an appointment.`, type: 'request' };
            } else {
              return { id: apt._id, title: 'Upcoming Appointment', message: `You have an appointment with ${apt.mother?.fullName} on ${new Date(apt.scheduledAt).toLocaleDateString()}.`, type: 'upcoming' };
            }
          });
          
        setNotifications(notifs.slice(0, 5)); // Show latest 5
      } catch (error) {
        console.error("Failed to fetch notifications", error);
      }
    };
    fetchNotifications();
  }, [user.role]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('mamacare_token');
    localStorage.removeItem('mamacare_user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-gray-50">
      
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col hidden md:flex">
        <div className="h-20 flex items-center px-6 border-b border-gray-100">
          <img src={logo} alt="MamaCare+" className="h-10 object-contain" />
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname.includes(item.path);
            return (
              <Link 
                key={item.name}
                to={item.path} 
                className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                  isActive 
                    ? 'bg-mamacare-dark text-white' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-mamacare-dark'
                }`}
              >
                {item.icon}
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-lg font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Top Header */}
        <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-8 relative">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search..." 
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
            />
          </div>

          <div className="flex items-center gap-4">
            {/* Notification Bell */}
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-2 text-gray-400 hover:text-mamacare-dark relative transition-colors"
              >
                <Bell size={20} />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-2 w-2 h-2 bg-red-500 rounded-full"></span>
                )}
              </button>

              {/* Notification Dropdown */}
              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50">
                  <div className="p-4 border-b border-gray-100">
                    <h3 className="font-bold text-gray-800">Notifications</h3>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-sm text-gray-500">
                        No new notifications
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div key={notif.id} className="p-4 border-b border-gray-50 hover:bg-gray-50 cursor-pointer flex gap-3">
                          <div className={`mt-0.5 ${notif.type === 'request' ? 'text-orange-500' : 'text-green-500'}`}>
                            {notif.type === 'request' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800">{notif.title}</p>
                            <p className="text-xs text-gray-500 mt-1">{notif.message}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-3 border-t border-gray-100 text-center bg-gray-50 rounded-b-xl">
                    <button 
                      onClick={() => { navigate('/appointments'); setIsNotificationsOpen(false); }}
                      className="text-xs font-semibold text-mamacare-dark hover:underline"
                    >
                      View all appointments
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            {/* User Profile */}
            <div className="flex items-center gap-3 border-l pl-4 border-gray-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-gray-800">{user.fullName}</p>
                <p className="text-xs text-gray-500">
                  {user.role === 'HEALTH_WORKER' ? 'Healthcare Worker' : user.role === 'ADMIN' ? 'Administrator' : user.role}
                </p>
              </div>
              <div className="w-10 h-10 bg-mamacare-light rounded-full flex items-center justify-center text-white font-bold cursor-pointer hover:opacity-90 transition-opacity">
                {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
              </div>
            </div>
          </div>
        </header>
        
        {/* Page Content */}
        <div className="p-8 flex-1 overflow-auto">
          <Outlet />
        </div>
      </main>
      
    </div>
  );
}