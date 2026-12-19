import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, Bell, Users, Calendar, AlertTriangle, Clock, Loader2, X,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

export default function OverviewPage() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userName, setUserName] = useState('Doctor');

  // Search + notifications
  const [searchQuery, setSearchQuery] = useState('');
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_read_notifs') || '[]');
    } catch {
      return [];
    }
  });
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raw = localStorage.getItem('mamacare_user');
    if (raw) {
      try {
        const u = JSON.parse(raw);
        setUserName((u.fullName || 'Doctor').split(' ').pop());
      } catch {}
    }

    const fetchAll = async () => {
      setIsLoading(true);
      try {
        const [aptRes, patRes, fuRes] = await Promise.allSettled([
          axiosClient.get('/appointments/worker-appointments'),
          axiosClient.get('/healthcare-workers/my-mothers'),
          axiosClient.get('/follow-ups/worker'),
        ]);
        if (aptRes.status === 'fulfilled') setAppointments(aptRes.value.data.appointments || []);
        if (patRes.status === 'fulfilled') setPatients(patRes.value.data.mothers || []);
        if (fuRes.status === 'fulfilled') setFollowUps(fuRes.value.data.followUps || []);
      } catch (error) {
        console.error('Dashboard fetch failed:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAll();
  }, []);

  // Close the notification dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // ---- DERIVED DATA ----
  const now = new Date();
  const isToday = (dateStr: string) => {
    const d = new Date(dateStr);
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  };

  const todaysAppointments = appointments.filter(
    (a) => isToday(a.scheduledAt) && a.status === 'ACCEPTED'
  );
  const pendingFollowUps = appointments.filter((a) => a.status === 'ASSIGNED').length;
  const missedCount = appointments.filter((a) => a.status === 'MISSED').length;

  const upcoming = useMemo(
    () =>
      appointments
        .filter((a) => ['ASSIGNED', 'ACCEPTED'].includes(a.status))
        .sort(
          (a, b) =>
            new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
        )
        .slice(0, 5),
    [appointments]
  );

  const fuDueToday = followUps.filter(
    (f) => f.status === 'PENDING' && isToday(f.dueAt)
  ).length;
  const fuOverdue = followUps.filter(
    (f) => f.status === 'PENDING' && new Date(f.dueAt) < now
  ).length;
  const fuCompleted = followUps.filter((f) => f.status === 'COMPLETED').length;

  // Schedule list — the doctor's own card; extend with facility workers later if needed
  const scheduleList = [
    {
      _id: 'me',
      user: { fullName: `Dr. ${userName}` },
      availabilityStatus: 'AVAILABLE',
    },
  ];

  // ---- SEARCH FILTERING ----
  const q = searchQuery.trim().toLowerCase();

  const filteredPatients = useMemo(() => {
    if (!q) return patients;
    return patients.filter(
      (p: any) =>
        (p.fullName || '').toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q)
    );
  }, [patients, q]);

  const filteredUpcoming = useMemo(() => {
    if (!q) return upcoming;
    return upcoming.filter(
      (a: any) =>
        (a.mother?.fullName || '').toLowerCase().includes(q) ||
        (a.reason || '').toLowerCase().includes(q)
    );
  }, [upcoming, q]);

  // ---- NOTIFICATIONS ----
  // Build a live list of notifications from the data we have
  const notifications = useMemo(() => {
    const list: {
      id: string;
      message: string;
      time: string;
      target: string;
      kind: 'assigned' | 'today' | 'missed' | 'followup';
    }[] = [];

    // New assigned appointments waiting for the doctor's response
    appointments
      .filter((a) => a.status === 'ASSIGNED')
      .slice(0, 5)
      .forEach((a) => {
        list.push({
          id: `assigned-${a._id}`,
          message: `${a.mother?.fullName || 'A patient'} has been assigned — waiting for you to accept.`,
          time: new Date(a.scheduledAt).toLocaleDateString(),
          target: '/doctor/appointments',
          kind: 'assigned',
        });
      });

    // Today's appointments
    todaysAppointments.slice(0, 3).forEach((a) => {
      list.push({
        id: `today-${a._id}`,
        message: `Appointment today with ${a.mother?.fullName || 'a patient'} at ${new Date(a.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
        time: 'Today',
        target: '/doctor/appointments',
        kind: 'today',
      });
    });

    // Missed appointments
    appointments
      .filter((a) => a.status === 'MISSED')
      .slice(0, 3)
      .forEach((a) => {
        list.push({
          id: `missed-${a._id}`,
          message: `${a.mother?.fullName || 'A patient'} missed an appointment — consider scheduling a follow-up.`,
          time: new Date(a.scheduledAt).toLocaleDateString(),
          target: '/doctor/follow-up',
          kind: 'missed',
        });
      });

    // Follow-ups due today or overdue
    followUps
      .filter((f) => f.status === 'PENDING' && new Date(f.dueAt) <= now)
      .slice(0, 3)
      .forEach((f) => {
        list.push({
          id: `followup-${f._id}`,
          message: `Follow-up for ${f.mother?.fullName || 'a patient'} is due — "${f.reason}".`,
          time: new Date(f.dueAt).toLocaleDateString(),
          target: '/doctor/follow-up',
          kind: 'followup',
        });
      });

    // Sort: unread first
    return list.sort((a, b) => {
      const aRead = readIds.includes(a.id);
      const bRead = readIds.includes(b.id);
      return aRead === bRead ? 0 : aRead ? 1 : -1;
    });
  }, [appointments, followUps, todaysAppointments, now, readIds]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const handleNotificationClick = (n: (typeof notifications)[number]) => {
    const nextRead = Array.from(new Set([...readIds, n.id]));
    setReadIds(nextRead);
    localStorage.setItem('mamacare_read_notifs', JSON.stringify(nextRead));
    setIsNotificationsOpen(false);
    navigate(n.target);
  };

  const markAllRead = () => {
    const ids = notifications.map((n) => n.id);
    setReadIds(ids);
    localStorage.setItem('mamacare_read_notifs', JSON.stringify(ids));
  };

  // ---- Greeting + labels ----
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'ACCEPTED': return 'Scheduled';
      case 'ASSIGNED': return 'Pending';
      case 'ATTENDED': return 'Attended';
      case 'MISSED': return 'Missed';
      case 'REJECTED': return 'Rejected';
      case 'CANCELLED': return 'Cancelled';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
      case 'ATTENDED': return 'text-green-400';
      case 'ASSIGNED': return 'text-orange-400';
      case 'MISSED':
      case 'REJECTED':
      case 'CANCELLED': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const maskPhone = (phone: string) => {
    if (!phone) return '—';
    return phone.replace(/(\d{3})\d+(\d{3})/, '$1***$2');
  };

  return (
    <div className="min-h-screen bg-[#E8F0EE] p-4 md:p-6 -m-4 md:-m-8">
      <div className="max-w-[1600px] mx-auto">
        {/* TOP BAR */}
        <div className="bg-white rounded-2xl p-3 mb-6 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3 flex-wrap">
            <Link to="/doctor/dashboard" className="flex items-center gap-2">
              <img src="/mamacare-logo.png" alt="MamaCare+" className="w-9 h-9 object-contain" />
            </Link>
            <Link
              to="/doctor/dashboard"
              className="px-4 py-2 rounded-full text-sm font-medium bg-[#00765d] text-white shadow-sm"
            >
              Dashboard
            </Link>
            <Link
              to="/doctor/appointments"
              className="px-4 py-2 rounded-full text-sm font-medium border border-[#00765d] text-[#00765d] hover:bg-[#00765d]/5"
            >
              Appointments
            </Link>
            <Link
              to="/doctor/messages"
              className="px-4 py-2 rounded-full text-sm font-medium border border-[#00765d] text-[#00765d] hover:bg-[#00765d]/5"
            >
              Communication
            </Link>
            <Link
              to="/doctor/attendance"
              className="px-4 py-2 rounded-full text-sm font-medium border border-[#00765d] text-[#00765d] hover:bg-[#00765d]/5 leading-tight"
            >
              Attendance and<br />Follow up
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {/* SEARCH — now wired to filter */}
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search patients, appointments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-9 py-2 border border-gray-200 rounded-full text-sm w-52 focus:outline-none focus:ring-2 focus:ring-[#00765d]/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* NOTIFICATION BELL — wired with dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsNotificationsOpen((v) => !v)}
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 relative"
              >
                <Bell size={18} className="text-gray-600" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-gray-200 z-50">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                    <span className="font-bold text-gray-800">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-xs font-medium text-[#00765d] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-gray-500">
                        No new notifications
                      </div>
                    ) : (
                      notifications.map((n) => {
                        const isRead = readIds.includes(n.id);
                        return (
                          <button
                            key={n.id}
                            onClick={() => handleNotificationClick(n)}
                            className={`w-full text-left p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                              isRead ? 'opacity-60' : ''
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              {!isRead && (
                                <span className="mt-1.5 w-2 h-2 rounded-full bg-[#00765d] shrink-0" />
                              )}
                              <div className={`min-w-0 flex-1 ${isRead ? 'ml-4' : ''}`}>
                                <p className="text-sm text-gray-800 leading-snug">
                                  {n.message}
                                </p>
                                <p className="text-xs text-gray-400 mt-1">{n.time}</p>
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          {/* LEFT — main content */}
          <div className="space-y-6">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Dashboard</p>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{getGreeting()}</h1>
            </div>

            {isLoading ? (
              <div className="bg-white rounded-2xl p-12 flex justify-center">
                <Loader2 className="animate-spin text-[#00765d]" size={32} />
              </div>
            ) : (
              <>
                {/* STAT CARDS + SCHEDULE ROW */}
                <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_320px] gap-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-[#00765d] text-white rounded-2xl p-5 flex flex-col justify-between min-h-[140px]">
                      <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                        <Users size={16} />
                      </div>
                      <div>
                        <p className="text-xs opacity-80 mb-1">Total Mothers</p>
                        <p className="text-3xl font-bold">{patients.length}</p>
                      </div>
                    </div>
                    <div className="bg-[#00765d] text-white rounded-2xl p-5 flex flex-col justify-between min-h-[140px]">
                      <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                        <Calendar size={16} />
                      </div>
                      <div>
                        <p className="text-xs opacity-80 mb-1">Appointments Today</p>
                        <p className="text-3xl font-bold">{todaysAppointments.length}</p>
                      </div>
                    </div>
                    <div className="bg-[#00765d] text-white rounded-2xl p-5 flex flex-col justify-between min-h-[140px]">
                      <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                        <AlertTriangle size={16} />
                      </div>
                      <div>
                        <p className="text-xs opacity-80 mb-1">Missed Appointments</p>
                        <p className="text-3xl font-bold">
                          {String(missedCount).padStart(2, '0')}
                        </p>
                      </div>
                    </div>
                    <div className="bg-[#00765d] text-white rounded-2xl p-5 flex flex-col justify-between min-h-[140px]">
                      <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                        <Clock size={16} />
                      </div>
                      <div>
                        <p className="text-xs opacity-80 mb-1">Pending follow-up</p>
                        <p className="text-3xl font-bold">{pendingFollowUps}</p>
                      </div>
                    </div>
                  </div>

                  {/* Doctor's Schedule */}
                  <div className="bg-[#E29A6A] rounded-2xl p-4 flex flex-col">
                    <h3 className="font-bold text-gray-900 mb-3 text-sm">Doctor's Schedule</h3>
                    <div className="space-y-2 flex-1">
                      {scheduleList.slice(0, 4).map((w: any) => (
                        <div
                          key={w._id}
                          className="bg-white rounded-lg px-3 py-2 flex items-center justify-between"
                        >
                          <span className="text-xs font-medium text-gray-800">
                            {w.user?.fullName ? `Dr. ${w.user.fullName}` : 'Doctor'}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              w.availabilityStatus === 'UNAVAILABLE'
                                ? 'bg-gray-100 text-gray-600'
                                : 'bg-[#00765d] text-white'
                            }`}
                          >
                            {w.availabilityStatus === 'UNAVAILABLE' ? 'Unavailable' : 'Available'}
                          </span>
                        </div>
                      ))}
                    </div>
                    <Link
                      to="/doctor/availability"
                      className="text-center text-xs font-medium text-gray-800 hover:underline mt-3"
                    >
                      See all
                    </Link>
                  </div>
                </div>

                {/* UPCOMING + FOLLOW-UP OVERVIEW ROW */}
                <div className="grid grid-cols-1 md:grid-cols-[1fr_320px] gap-5">
                  <div className="bg-[#004D40] text-white rounded-2xl p-5">
                    <h3 className="font-bold text-sm mb-3">Upcoming Appointments</h3>
                    {filteredUpcoming.length === 0 ? (
                      <p className="text-xs text-white/70 py-4">
                        {q ? 'No matching appointments.' : 'No upcoming appointments.'}
                      </p>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-white/70 border-b border-white/10">
                            <th className="py-2 font-medium">Patient</th>
                            <th className="py-2 font-medium">Appointment</th>
                            <th className="py-2 font-medium">Time</th>
                            <th className="py-2 font-medium text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredUpcoming.map((apt) => (
                            <tr key={apt._id} className="border-b border-white/5 last:border-0">
                              <td className="py-2 truncate max-w-[120px]">
                                {apt.mother?.fullName || 'Unknown'}
                              </td>
                              <td className="py-2 truncate max-w-[120px]">
                                {apt.reason || '—'}
                              </td>
                              <td className="py-2 whitespace-nowrap">
                                {new Date(apt.scheduledAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </td>
                              <td className="py-2 text-right">
                                <span className={getStatusColor(apt.status)}>
                                  {getStatusLabel(apt.status)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Follow-up overview */}
                  <div className="bg-[#E29A6A] rounded-2xl p-4 flex flex-col">
                    <h3 className="font-bold text-gray-900 text-sm mb-3 text-center">
                      Follow-up overview
                    </h3>
                    <div className="space-y-2 flex-1">
                      <div className="bg-white rounded-lg px-3 py-2 flex items-center justify-between">
                        <span className="text-xs text-gray-800">Follow-ups due today</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-800 bg-gray-100 px-2 py-0.5 rounded-full">
                            {fuDueToday}
                          </span>
                          <span className="w-2 h-2 rounded-full bg-yellow-400" />
                        </div>
                      </div>
                      <div className="bg-white rounded-lg px-3 py-2 flex items-center justify-between">
                        <span className="text-xs text-gray-800">Overdue follow-ups</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-800 bg-gray-100 px-2 py-0.5 rounded-full">
                            {fuOverdue}
                          </span>
                          <span className="w-2 h-2 rounded-full bg-red-500" />
                        </div>
                      </div>
                      <div className="bg-white rounded-lg px-3 py-2 flex items-center justify-between">
                        <span className="text-xs text-gray-800">Completed follow-ups</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-800 bg-gray-100 px-2 py-0.5 rounded-full">
                            {fuCompleted}
                          </span>
                          <span className="w-2 h-2 rounded-full bg-green-500" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* RIGHT — Patients list panel */}
          <div className="bg-[#004D40] text-white rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm">Patients</h3>
              {q && (
                <span className="text-[11px] text-white/70">
                  {filteredPatients.length} of {patients.length}
                </span>
              )}
            </div>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="animate-spin text-white/60" size={24} />
              </div>
            ) : filteredPatients.length === 0 ? (
              <p className="text-xs text-white/70 py-4">
                {q ? 'No patients match your search.' : 'No patients assigned yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-white/70 border-b border-white/10">
                      <th className="py-2 font-medium">Mother</th>
                      <th className="py-2 font-medium">Phone</th>
                      <th className="py-2 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPatients.slice(0, 10).map((p: any) => (
                      <tr key={p._id} className="border-b border-white/5 last:border-0">
                        <td className="py-2 truncate max-w-[120px]">
                          {p.fullName || '—'}
                        </td>
                        <td className="py-2 whitespace-nowrap">{maskPhone(p.phone)}</td>
                        <td className="py-2 text-right">
                          <span className="text-green-400">Active</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}