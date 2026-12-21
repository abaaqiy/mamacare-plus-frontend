import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  MessageSquare,
  FileText,
  User,
  ChevronRight,
  Clock,
  Bell,
  XCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { toast } from 'sonner';
import OnboardingPromptModal from '../../components/OnboardingPromptModal';

type Appointment = {
  _id: string;
  reference?: string;
  appointmentType?: string;
  appointmentDate?: string;
  date?: string;
  scheduledAt?: string;
  timeSlot?: string;
  status: string;
  reason?: string;
  doctor?: { fullName?: string; specialty?: string; user?: { fullName?: string } };
  healthcareWorker?: {
    specialty?: string;
    availabilityStatus?: string;
    user?: { fullName?: string; phone?: string };
  };
  facility?: { name?: string; address?: string; city?: string; state?: string };
};

type FollowUp = {
  _id: string;
  title?: string;
  message?: string;
  dueDate?: string;
  date?: string;
};

export default function PatientDashboard() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [latestGestationalAge, setLatestGestationalAge] = useState<number | null>(null);
  const [showPromptModal, setShowPromptModal] = useState(false);

  const [user, setUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_user') || '{}');
    } catch {
      return {};
    }
  });

  const onboardingRaw = (() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_onboarding_data') || '{}');
    } catch {
      return {};
    }
  })();

  const onboardingComplete = Boolean(user?.onboardingComplete || onboardingRaw?.onboardingComplete);

  const fetchDashboardData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [apptRes, followRes, recRes] = await Promise.allSettled([
        axiosClient.get('/appointments/my-appointments'),
        axiosClient.get('/follow-ups/mother'),
        axiosClient.get('/maternal-records/my-records'),
      ]);

      if (apptRes.status === 'fulfilled') {
        const list = apptRes.value.data?.appointments || apptRes.value.data?.data || [];
        setAppointments(Array.isArray(list) ? list : []);
      }
      if (followRes.status === 'fulfilled') {
        const list = followRes.value.data?.followUps || followRes.value.data?.data || [];
        setFollowUps(Array.isArray(list) ? list : []);
      }
      if (recRes.status === 'fulfilled') {
        const list = recRes.value.data?.records || recRes.value.data?.data || [];
        if (Array.isArray(list) && list.length > 0 && list[0]?.gestationalAge) {
          const parsed = parseInt(String(list[0].gestationalAge), 10);
          if (!isNaN(parsed)) setLatestGestationalAge(parsed);
        }
      }

      setLastUpdated(new Date());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial fetch + auto-refresh every 15 seconds so doctor updates appear
  useEffect(() => {
    fetchDashboardData(false);

    const interval = setInterval(() => {
      fetchDashboardData(true);
    }, 15000);

    const onFocus = () => fetchDashboardData(true);
    const onUserUpdated = () => {
      try {
        const updated = JSON.parse(localStorage.getItem('mamacare_user') || '{}');
        const raw = localStorage.getItem('mamacare_onboarding_data');
        const onboarding = raw ? JSON.parse(raw) : {};
        setUser({ ...updated, ...onboarding });
      } catch {
        // ignore
      }
      fetchDashboardData(true);
    };

    window.addEventListener('focus', onFocus);
    window.addEventListener('mamacare:user-updated', onUserUpdated);
    window.addEventListener('storage', onUserUpdated);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('mamacare:user-updated', onUserUpdated);
      window.removeEventListener('storage', onUserUpdated);
    };
  }, [fetchDashboardData]);

  useEffect(() => {
    if (!onboardingComplete) {
      const dismissed = sessionStorage.getItem('mamacare_onboarding_modal_dismissed');
      if (!dismissed) setShowPromptModal(true);
    }
  }, [onboardingComplete]);

  const getDate = (a: Appointment) => a.scheduledAt || a.appointmentDate || a.date || '';

  const upcoming = appointments
    .filter((a) => ['ASSIGNED', 'ACCEPTED'].includes(a.status))
    .sort((a, b) => new Date(getDate(a)).getTime() - new Date(getDate(b)).getTime());

  const nextAppointment = upcoming[0];

  const getDoctorName = (a?: Appointment) =>
    a?.healthcareWorker?.user?.fullName ||
    a?.doctor?.fullName ||
    a?.doctor?.user?.fullName ||
    '';

  const getDoctorSpecialty = (a?: Appointment) =>
    a?.healthcareWorker?.specialty || a?.doctor?.specialty || '';

  const weeksPregnant =
    latestGestationalAge ||
    (onboardingRaw?.weeksPregnant ? Number(onboardingRaw.weeksPregnant) : null);

  const badgeFor = (status: string) => {
    if (status === 'ASSIGNED' || status === 'ACCEPTED') {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#E6F4F1] text-[#00765d]">
          Scheduled
        </span>
      );
    }
    if (status === 'ATTENDED') {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
          Attended
        </span>
      );
    }
    if (status === 'MISSED') {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
          Missed
        </span>
      );
    }
    if (status === 'CANCELLED' || status === 'REJECTED') {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
          Cancelled
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
        {status}
      </span>
    );
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await axiosClient.patch(`/appointments/${id}/cancel`);
      setAppointments((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status: 'CANCELLED' } : a))
      );
      toast.success('Appointment cancelled.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not cancel appointment.');
    }
  };

  const formatDate = (val?: string) => {
    if (!val) return '—';
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    return d.toLocaleDateString('en-GB', {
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

  const firstName = (user?.fullName || 'there').split(' ')[0];

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* POP-UP MODAL PROMPT */}
      <OnboardingPromptModal
        open={showPromptModal}
        onClose={() => {
          sessionStorage.setItem('mamacare_onboarding_modal_dismissed', '1');
          setShowPromptModal(false);
        }}
        onComplete={() => {
          setShowPromptModal(false);
          fetchDashboardData(true);
        }}
      />

      {/* INLINE BANNER */}
      {!onboardingComplete && (
        <div className="bg-[#FFF7F0] border border-[#E29A6A]/40 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#004D40]">
              Finish setting up your profile here
            </h2>
            <p className="text-sm text-gray-600 mt-0.5">
              Complete your health preferences so your care team can support you better.
            </p>
          </div>
          <button
            onClick={() => setShowPromptModal(true)}
            className="shrink-0 bg-[#00765d] hover:bg-[#00614d] text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-all flex items-center gap-1.5"
          >
            Complete setup <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* HERO */}
      <div className="bg-[#E6F4F1] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#004D40]">
            Welcome, {firstName}
          </h1>
          <p className="text-sm text-gray-600">
            Your care team is here to support you every step of the way.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {weeksPregnant ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-full text-xs font-semibold text-[#00765d]">
                <Clock size={14} /> Pregnancy · Week {weeksPregnant}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-full text-xs font-semibold text-[#00765d]">
                <Clock size={14} /> Maternal care
              </span>
            )}
            <button
              onClick={() => navigate('/patient/book')}
              className="bg-[#00765d] hover:bg-[#00614d] text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-all"
            >
              Book appointment
            </button>
            <button
              onClick={() => fetchDashboardData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/70 hover:bg-white rounded-lg text-xs font-semibold text-[#004D40] transition-all disabled:opacity-60"
              title={`Last updated ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`}
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        <div className="hidden md:flex items-center justify-center w-44 h-44 bg-white/60 rounded-2xl">
          <svg viewBox="0 0 120 120" className="w-32 h-32 text-[#00765d]" fill="none">
            <circle cx="60" cy="60" r="50" fill="#E6F4F1" />
            <path
              d="M40 75c0-11 9-20 20-20s20 9 20 20"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="60" cy="44" r="11" stroke="currentColor" strokeWidth="4" />
            <path
              d="M52 60c4 4 12 4 16 0"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {/* CARE SCHEDULE */}
      <div>
        <h2 className="text-lg font-bold text-[#004D40] mb-3">Your care schedule</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-[#E6F4F1] p-5">
            <div className="flex items-center gap-2 mb-3">
              <Calendar size={18} className="text-[#00765d]" />
              <h3 className="text-sm font-semibold text-[#004D40]">Next appointment</h3>
            </div>
            {loading ? (
              <p className="text-sm text-gray-400">Loading...</p>
            ) : nextAppointment ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-800">
                    {nextAppointment.appointmentType || 'Appointment'}
                  </p>
                  {badgeFor(nextAppointment.status)}
                </div>
                <p className="text-xs text-gray-500">
                  {formatDate(getDate(nextAppointment))}
                  {formatTime(getDate(nextAppointment))
                    ? ` · ${formatTime(getDate(nextAppointment))}`
                    : ''}
                </p>
                {getDoctorName(nextAppointment) && (
                  <p className="text-xs text-gray-500">
                    Dr. {getDoctorName(nextAppointment)}
                    {getDoctorSpecialty(nextAppointment)
                      ? ` · ${getDoctorSpecialty(nextAppointment)}`
                      : ''}
                  </p>
                )}
                {nextAppointment.facility?.name && (
                  <p className="text-xs text-gray-500">
                    {nextAppointment.facility.name}
                    {nextAppointment.facility.city
                      ? ` · ${nextAppointment.facility.city}`
                      : ''}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No upcoming appointment scheduled.</p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#E6F4F1] p-5">
            <div className="flex items-center gap-2 mb-3">
              <Bell size={18} className="text-[#00765d]" />
              <h3 className="text-sm font-semibold text-[#004D40]">Care reminders</h3>
            </div>
            {followUps.length === 0 ? (
              <p className="text-sm text-gray-500">No reminders right now.</p>
            ) : (
              <ul className="space-y-2">
                {followUps.slice(0, 3).map((f) => (
                  <li key={f._id} className="text-xs text-gray-600 flex items-start gap-2">
                    <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#E29A6A] shrink-0" />
                    <span>
                      {f.title || f.message || 'Follow-up reminder'}
                      {f.dueDate || f.date
                        ? ` · ${formatDate(f.dueDate || f.date)}`
                        : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div>
        <h2 className="text-lg font-bold text-[#004D40] mb-3">Quick actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => navigate('/patient/messages')}
            className="bg-white rounded-2xl border border-[#E6F4F1] p-4 flex items-center justify-between hover:border-[#00765d] transition-all"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#E6F4F1] flex items-center justify-center text-[#00765d]">
                <MessageSquare size={18} />
              </span>
              <span className="text-sm font-semibold text-[#004D40]">Messages</span>
            </div>
            <ChevronRight size={18} className="text-gray-400" />
          </button>

          <button
            onClick={() => navigate('/patient/records')}
            className="bg-white rounded-2xl border border-[#E6F4F1] p-4 flex items-center justify-between hover:border-[#00765d] transition-all"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#E6F4F1] flex items-center justify-center text-[#00765d]">
                <FileText size={18} />
              </span>
              <span className="text-sm font-semibold text-[#004D40]">Health records</span>
            </div>
            <ChevronRight size={18} className="text-gray-400" />
          </button>

          <button
            onClick={() => navigate('/patient/profile')}
            className="bg-white rounded-2xl border border-[#E6F4F1] p-4 flex items-center justify-between hover:border-[#00765d] transition-all"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#E6F4F1] flex items-center justify-center text-[#00765d]">
                <User size={18} />
              </span>
              <span className="text-sm font-semibold text-[#004D40]">My profile</span>
            </div>
            <ChevronRight size={18} className="text-gray-400" />
          </button>
        </div>
      </div>

      {/* YOUR MATERNAL CARE */}
      <div className="bg-[#FFF7F0] rounded-2xl p-6">
        <h2 className="text-lg font-bold text-[#004D40] mb-2">Your maternal care</h2>
        <p className="text-sm text-gray-600">
          {onboardingRaw?.maternalStatus
            ? `Current status: ${onboardingRaw.maternalStatus}`
            : 'Complete your profile setup to personalise your maternal care.'}
        </p>
      </div>

      {/* ALL APPOINTMENTS */}
      <div>
        <h2 className="text-lg font-bold text-[#004D40] mb-3">All appointments</h2>
        {loading ? (
          <p className="text-sm text-gray-400">Loading appointments...</p>
        ) : appointments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E6F4F1] p-6 text-sm text-gray-500">
            You have no appointments yet.{' '}
            <button
              onClick={() => navigate('/patient/book')}
              className="text-[#00765d] font-semibold hover:underline"
            >
              Book your first appointment
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {appointments.map((a) => (
              <div
                key={a._id}
                className="bg-white rounded-2xl border border-[#E6F4F1] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#004D40]">
                    {a.appointmentType || 'Appointment'}
                    {a.reference ? ` · ${a.reference}` : ''}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {formatDate(getDate(a))}
                    {formatTime(getDate(a)) ? ` · ${formatTime(getDate(a))}` : ''}
                    {getDoctorName(a) ? ` · Dr. ${getDoctorName(a)}` : ''}
                  </p>
                  {a.facility?.name && (
                    <p className="text-xs text-gray-400 mt-0.5">{a.facility.name}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {badgeFor(a.status)}
                  {['ASSIGNED', 'ACCEPTED'].includes(a.status) && (
                    <button
                      onClick={() => handleCancel(a._id)}
                      className="text-xs font-medium text-red-500 hover:underline flex items-center gap-1"
                    >
                      <XCircle size={14} /> Cancel
                    </button>
                  )}
                  {a.status === 'ATTENDED' && (
                    <CheckCircle2 size={16} className="text-green-600" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}