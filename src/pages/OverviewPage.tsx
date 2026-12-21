import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  ArrowRight,
  Bell,
  Activity,
} from 'lucide-react';
import { getWorkerAppointments } from '../api/appointments';

export default function OverviewPage() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_user') || '{}');
    } catch {
      return {};
    }
  })();

  const [doctorName, setDoctorName] = useState<string>(storedUser?.fullName || 'Doctor');

  useEffect(() => {
    const sync = () => {
      try {
        const u = JSON.parse(localStorage.getItem('mamacare_user') || '{}');
        if (u?.fullName) setDoctorName(u.fullName);
      } catch {
        // ignore
      }
    };
    window.addEventListener('mamacare:user-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('mamacare:user-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    getWorkerAppointments()
      .then((data) => {
        setAppointments(data.appointments || []);
      })
      .catch(() => setAppointments([]))
      .finally(() => setLoading(false));
  }, []);

  const pendingRequests = appointments.filter((a) => a.status === 'PENDING');
  const confirmedUpcoming = appointments
    .filter((a) => a.status === 'ACCEPTED' || a.status === 'ASSIGNED')
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  const attendedCount = appointments.filter((a) => a.status === 'ATTENDED').length;
  const missedCount = appointments.filter((a) => a.status === 'MISSED').length;
  const totalPatients = new Set(
    appointments.map((a) => a.mother?._id).filter(Boolean)
  ).size;

  const nextAppointment = confirmedUpcoming[0];

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  // Extract only the first name and prefix with "Dr."
  const formattedDoctorName = (() => {
    const raw = (doctorName || '').trim();
    if (!raw) return 'Doctor';
    const withoutTitle = raw.replace(/^dr\.?\s+/i, '');
    const firstName = withoutTitle.split(/\s+/)[0] || 'Doctor';
    return `Dr. ${firstName}`;
  })();

  const statusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700">Pending</span>;
      case 'ACCEPTED':
      case 'ASSIGNED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">Scheduled</span>;
      case 'REJECTED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">Rejected</span>;
      case 'ATTENDED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">Attended</span>;
      case 'MISSED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-600">Missed</span>;
      case 'CANCELLED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-500">Cancelled</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-600">{status}</span>;
    }
  };

  const formatDate = (val?: string) => {
    if (!val) return '—';
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    return d.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatTime = (val?: string) => {
    if (!val) return '';
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const recentAppointments = [...appointments]
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
    .slice(0, 5);

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      {/* GREETING HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-800">
            {greeting}, {formattedDoctorName}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Review booking requests, manage your schedule, and follow up with patients.
          </p>
        </div>
        <button
          onClick={() => navigate('/doctor/appointments')}
          className="inline-flex items-center gap-2 bg-[#00765d] hover:bg-[#00614d] text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-all shrink-0"
        >
          View all appointments <ArrowRight size={16} />
        </button>
      </div>

      {/* PENDING REQUESTS BANNER */}
      {pendingRequests.length > 0 && (
        <div className="bg-[#FFF7F0] border border-[#E29A6A]/40 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#E29A6A] shrink-0">
              <Bell size={18} />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#004D40]">
                {pendingRequests.length} appointment request{pendingRequests.length === 1 ? '' : 's'} waiting for you
              </h2>
              <p className="text-sm text-gray-600 mt-0.5">
                Accept or reject patient bookings so their schedules are confirmed.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/doctor/appointments')}
            className="shrink-0 bg-[#00765d] hover:bg-[#00614d] text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-all flex items-center gap-1.5"
          >
            Review requests <ArrowRight size={16} />
          </button>
        </div>
      )}

      {/* STAT CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-11 h-11 rounded-full bg-orange-50 flex items-center justify-center text-orange-600 mb-3">
            <AlertCircle size={22} />
          </div>
          <p className="text-sm font-medium text-gray-500">Pending requests</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {loading ? '-' : pendingRequests.length}
          </p>
          <p className="text-xs text-gray-400 mt-1">Awaiting your decision</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-11 h-11 rounded-full bg-green-50 flex items-center justify-center text-green-600 mb-3">
            <Calendar size={22} />
          </div>
          <p className="text-sm font-medium text-gray-500">Upcoming confirmed</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {loading ? '-' : confirmedUpcoming.length}
          </p>
          <p className="text-xs text-gray-400 mt-1">Scheduled with patients</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-11 h-11 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 mb-3">
            <CheckCircle2 size={22} />
          </div>
          <p className="text-sm font-medium text-gray-500">Attended</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {loading ? '-' : attendedCount}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {missedCount} missed
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-11 h-11 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 mb-3">
            <Users size={22} />
          </div>
          <p className="text-sm font-medium text-gray-500">Patients seen</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {loading ? '-' : totalPatients}
          </p>
          <p className="text-xs text-gray-400 mt-1">Unique patients booked</p>
        </div>
      </div>

      {/* NEXT APPOINTMENT + STATUS */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar size={18} className="text-[#00765d]" />
            <h2 className="text-base font-bold text-gray-800">Next confirmed appointment</h2>
          </div>

          {loading ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : nextAppointment ? (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-lg font-bold text-[#004D40]">
                  {nextAppointment.mother?.fullName || 'Patient'}
                </p>
                <p className="text-sm text-gray-600 flex items-center gap-1.5">
                  <Calendar size={14} /> {formatDate(nextAppointment.scheduledAt)}
                </p>
                <p className="text-sm text-gray-600 flex items-center gap-1.5">
                  <Clock size={14} /> {formatTime(nextAppointment.scheduledAt)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {nextAppointment.reason || 'Consultation'}
                </p>
              </div>
              <div className="flex flex-col items-start sm:items-end gap-2">
                {statusBadge(nextAppointment.status)}
                <button
                  onClick={() => navigate('/doctor/appointments')}
                  className="text-xs font-semibold text-[#00765d] hover:underline"
                >
                  View details →
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#F7FAF9] rounded-xl p-5 text-sm text-gray-600">
              No confirmed appointments scheduled yet.
              {pendingRequests.length > 0
                ? ' Accept pending requests to start filling your schedule.'
                : ' New patient bookings will appear here.'}
            </div>
          )}
        </div>

        <div className="bg-[#004D40] text-white rounded-2xl p-6 flex flex-col justify-between">
          <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center mb-4">
            <Activity size={22} />
          </div>
          <div>
            <p className="text-sm opacity-80">Practice status</p>
            <p className="text-xl font-bold mt-1 flex items-center gap-2">
              <span className="w-3 h-3 bg-green-400 rounded-full animate-pulse" /> Active
            </p>
            <p className="text-xs opacity-70 mt-1">
              Patients can book you when you're marked available and within your working hours.
            </p>
          </div>
        </div>
      </div>

      {/* RECENT APPOINTMENTS */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-800">Recent appointments</h2>
          <button
            onClick={() => navigate('/doctor/appointments')}
            className="text-xs font-semibold text-[#00765d] hover:underline"
          >
            See all
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Loading...</div>
        ) : recentAppointments.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No appointments yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {recentAppointments.map((apt) => (
              <div
                key={apt._id}
                className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-gray-50/50"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#004D40] truncate">
                    {apt.mother?.fullName || 'Patient'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatDate(apt.scheduledAt)} · {formatTime(apt.scheduledAt)}
                    {apt.reason ? ` · ${apt.reason}` : ''}
                  </p>
                </div>
                <div className="shrink-0">{statusBadge(apt.status)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}