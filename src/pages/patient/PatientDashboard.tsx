import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar, Clock, Loader2, MessageSquare, FileText, User,
  Bell, CheckCircle2, AlertCircle, Heart,
} from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../../api/axiosClient';
import { cancelAppointment, getMotherFollowUps } from '../../api/appointments';

type Appointment = any;
type FollowUp = any;
type Record = any;

export default function PatientDashboard() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [records, setRecords] = useState<Record[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('Patient');

  // ---- Load user name from localStorage ----
  useEffect(() => {
    try {
      const raw = localStorage.getItem('mamacare_user');
      if (raw) {
        const u = JSON.parse(raw);
        if (u?.fullName) setFullName(u.fullName);
      }
    } catch {}
  }, []);

  // ---- Fetch all dashboard data ----
  useEffect(() => {
    const fetchAll = async () => {
      setIsLoading(true);
      try {
        const [aptRes, fuRes, recRes] = await Promise.allSettled([
          axiosClient.get('/appointments/my-appointments'),
          getMotherFollowUps(),
          axiosClient.get('/maternal-records/my-records'),
        ]);
        if (aptRes.status === 'fulfilled') setAppointments(aptRes.value.data.appointments || []);
        if (fuRes.status === 'fulfilled') setFollowUps(fuRes.value.data.followUps || []);
        if (recRes.status === 'fulfilled') setRecords(recRes.value.data.records || []);
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAll();
  }, []);

  const now = useMemo(() => new Date(), []);

  const greeting = useMemo(() => {
    const hour = now.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, [now]);

  const firstName = fullName.split(' ')[0] || 'there';

  const nextAppointment = useMemo(() => {
    const upcoming = appointments
      .filter(
        (a) =>
          ['PENDING', 'ASSIGNED', 'ACCEPTED'].includes(a.status) &&
          new Date(a.scheduledAt) >= now
      )
      .sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      );
    return upcoming[0] || null;
  }, [appointments, now]);

  const pregnancyWeek = useMemo(() => {
    for (const r of records) {
      if (r.gestationalAge) {
        const match = String(r.gestationalAge).match(/(\d+)/);
        if (match) return Number(match[1]);
      }
    }
    return null;
  }, [records]);

  const pendingFollowUps = useMemo(
    () => followUps.filter((f) => f.status === 'PENDING'),
    [followUps]
  );
  const overdueFollowUps = useMemo(
    () => pendingFollowUps.filter((f) => new Date(f.dueAt) < now),
    [pendingFollowUps, now]
  );

  const careReminders = useMemo(() => {
    const list: { id: string; title: string; subtitle: string; tone: 'info' | 'warn' | 'ok' }[] = [];

    if (nextAppointment) {
      const days = Math.ceil(
        (new Date(nextAppointment.scheduledAt).getTime() - now.getTime()) / 86_400_000
      );
      const dateStr = new Date(nextAppointment.scheduledAt).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric',
      });
      const timeStr = new Date(nextAppointment.scheduledAt).toLocaleTimeString([], {
        hour: '2-digit', minute: '2-digit',
      });
      list.push({
        id: `appt-${nextAppointment._id}`,
        title: 'Prepare for your visit',
        subtitle: `${dateStr} · ${timeStr}${days >= 0 ? ` · in ${days} day${days === 1 ? '' : 's'}` : ''}`,
        tone: 'info',
      });
    }

    overdueFollowUps.slice(0, 2).forEach((f) => {
      list.push({
        id: `fu-${f._id}`,
        title: `Follow-up overdue: ${f.reason || 'Follow-up'}`,
        subtitle: `Was due ${new Date(f.dueAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
        tone: 'warn',
      });
    });

    const upcomingFU = pendingFollowUps.filter((f) => new Date(f.dueAt) >= now).slice(0, 2);
    upcomingFU.forEach((f) => {
      list.push({
        id: `fu-${f._id}`,
        title: f.reason || 'Follow-up reminder',
        subtitle: `Due ${new Date(f.dueAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
        tone: 'ok',
      });
    });

    return list.slice(0, 4);
  }, [nextAppointment, pendingFollowUps, overdueFollowUps, now]);

  const handleCancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    setCancellingId(id);
    try {
      await cancelAppointment(id);
      setAppointments((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status: 'CANCELLED' } : a))
      );
      toast.success('Appointment cancelled');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to cancel appointment');
    } finally {
      setCancellingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <span className="bg-orange-100 text-orange-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap">Pending Review</span>;
      case 'ASSIGNED':
        return <span className="bg-purple-100 text-purple-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap">Doctor Assigned</span>;
      case 'ACCEPTED':
        return <span className="bg-[#E6F4F1] text-[#00765d] px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap">Scheduled</span>;
      case 'REJECTED':
        return <span className="bg-red-100 text-red-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap">Rejected</span>;
      case 'CANCELLED':
        return <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap">Cancelled</span>;
      case 'ATTENDED':
        return <span className="bg-blue-100 text-blue-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap">Attended</span>;
      case 'MISSED':
        return <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap">Missed</span>;
      default:
        return <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold">{status}</span>;
    }
  };

  const getDoctorName = (apt: any) => {
    if (apt.healthcareWorker?.user?.fullName) {
      return `Dr. ${apt.healthcareWorker.user.fullName}`;
    }
    return 'Awaiting doctor assignment';
  };

  const getReminderIcon = (tone: 'info' | 'warn' | 'ok') => {
    switch (tone) {
      case 'warn':
        return <AlertCircle size={14} className="text-red-500" />;
      case 'ok':
        return <CheckCircle2 size={14} className="text-green-600" />;
      default:
        return <Bell size={14} className="text-[#00765d]" />;
    }
  };

  const scheduledDate = nextAppointment
    ? new Date(nextAppointment.scheduledAt).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric',
      })
    : '';
  const scheduledTime = nextAppointment
    ? new Date(nextAppointment.scheduledAt).toLocaleTimeString([], {
        hour: '2-digit', minute: '2-digit',
      })
    : '';

  return (
    <div className="max-w-[1100px] mx-auto space-y-8">

      {/* ===================== HERO ===================== */}
      <div className="bg-[#E6F4F1] rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="space-y-3 relative z-10">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            {greeting}, {firstName}
          </h1>
          <p className="text-sm md:text-base text-gray-600">
            Your maternal care overview for today.
          </p>

          {pregnancyWeek !== null && (
            <div className="inline-flex items-center gap-2 bg-white px-3 py-1.5 rounded-full text-xs font-semibold text-[#00765d] shadow-sm">
              <Heart size={12} /> Pregnancy · Week {pregnancyWeek}
            </div>
          )}

          <div>
            <Link
              to="/patient/book"
              className="inline-flex items-center gap-2 bg-[#00765d] hover:bg-[#00654f] text-white font-semibold px-5 py-2.5 rounded-lg shadow-sm transition-colors mt-1"
            >
              Book appointment
            </Link>
          </div>
        </div>

        {/* Illustration slot — swap for the PNG when you drop it in assets */}
        <div className="hidden md:flex w-44 h-44 items-center justify-center relative z-10">
          <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
            <rect x="55" y="90" width="90" height="70" rx="20" fill="#00765d" opacity="0.15" />
            <circle cx="100" cy="60" r="22" fill="#00765d" opacity="0.25" />
            <path d="M70 150c0-25 15-40 30-40s30 15 30 40" fill="#00765d" opacity="0.35" />
            <path d="M40 60c10-10 20-12 28-8" stroke="#E29A6A" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M160 130c-10 8-20 10-28 6" stroke="#E29A6A" strokeWidth="4" strokeLinecap="round" fill="none" />
          </svg>
        </div>
      </div>

      {/* ===================== YOUR CARE SCHEDULE ===================== */}
      <div>
        <h2 className="text-lg font-bold text-gray-900 mb-3">Your care schedule</h2>

        <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
          {/* Next appointment card */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            {isLoading ? (
              <div className="p-4 flex justify-center">
                <Loader2 className="animate-spin text-[#00765d]" size={24} />
              </div>
            ) : !nextAppointment ? (
              <div className="text-center py-4">
                <p className="font-bold text-gray-800 mb-1">No upcoming appointment</p>
                <p className="text-sm text-gray-500 mb-4">Book a consultation to get started.</p>
                <Link
                  to="/patient/book"
                  className="inline-block bg-[#00765d] text-white font-semibold px-4 py-2 rounded-lg text-sm hover:bg-[#00654f]"
                >
                  Book appointment
                </Link>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between mb-3">
                  <p className="text-sm font-medium text-gray-500">Next appointment</p>
                  {getStatusBadge(nextAppointment.status)}
                </div>

                <h3 className="text-lg font-bold text-gray-900 mb-1">
                  {nextAppointment.reason || 'Antenatal consultation'}
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  {nextAppointment.facility?.name || 'MamaCare Clinic'}
                  <span className="text-gray-300 mx-1.5">·</span>
                  {getDoctorName(nextAppointment)}
                </p>

                <p className="text-sm font-semibold text-gray-800 mb-5">
                  {scheduledDate}
                  <span className="text-gray-300 mx-1.5">·</span>
                  {scheduledTime}
                </p>

                <div className="flex justify-end">
                  <Link
                    to="/patient/dashboard"
                    className="bg-[#00765d] hover:bg-[#00654f] text-white font-semibold px-4 py-2 rounded-lg text-sm"
                  >
                    View appointment
                  </Link>
                </div>
              </>
            )}
          </div>

          {/* Care reminders card */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h3 className="font-bold text-gray-900 mb-4">Care reminders</h3>
            {isLoading ? (
              <div className="p-4 flex justify-center">
                <Loader2 className="animate-spin text-[#00765d]" size={20} />
              </div>
            ) : careReminders.length === 0 ? (
              <p className="text-sm text-gray-500">You're all caught up — no pending reminders.</p>
            ) : (
              <div className="space-y-4">
                {careReminders.map((r) => (
                  <div key={r.id} className="flex items-start gap-3">
                    <div className="mt-0.5">{getReminderIcon(r.tone)}</div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800">{r.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{r.subtitle}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-gray-400 mt-4">
              View appointment details before your visit.
            </p>
          </div>
        </div>
      </div>

      {/* ===================== QUICK ACTIONS ===================== */}
      <div>
        <h2 className="text-lg font-bold text-gray-900 mb-3">Quick actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/patient/messages"
            className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow flex items-center gap-3 group"
          >
            <MessageSquare size={20} className="text-[#00765d]" />
            <span className="font-semibold text-gray-800 group-hover:text-[#00765d]">Messages</span>
          </Link>
          <Link
            to="/patient/records"
            className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow flex items-center gap-3 group"
          >
            <FileText size={20} className="text-[#00765d]" />
            <span className="font-semibold text-gray-800 group-hover:text-[#00765d]">Health records</span>
          </Link>
          <Link
            to="/patient/profile"
            className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow flex items-center gap-3 group"
          >
            <User size={20} className="text-[#00765d]" />
            <span className="font-semibold text-gray-800 group-hover:text-[#00765d]">My profile</span>
          </Link>
        </div>
      </div>

      {/* ===================== YOUR MATERNAL CARE ===================== */}
      <div className="bg-[#FFF7F0] rounded-2xl p-6 border border-orange-100">
        <h2 className="text-lg font-bold text-gray-900 mb-2">Your maternal care</h2>
        <p className="text-sm font-semibold text-[#00765d] mb-1">Pregnancy resources</p>
        <p className="text-sm text-gray-600">
          Explore reviewed information for your current stage of care.
        </p>
      </div>

      {/* ===================== ALL APPOINTMENTS ===================== */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4">All appointments</h2>
        {isLoading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="animate-spin text-[#00765d]" />
          </div>
        ) : appointments.length === 0 ? (
          <div className="p-8 text-center text-gray-500 text-sm">
            You have no appointments yet.
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map((apt) => (
              <div
                key={apt._id}
                className="border border-gray-100 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md transition-shadow"
              >
                <div className="w-full md:w-auto">
                  <h3 className="font-bold text-sm md:text-base text-gray-900">
                    {getDoctorName(apt)}
                  </h3>
                  <p className="text-xs md:text-sm text-gray-500">
                    {apt.facility?.name || 'MamaCare Clinic'}
                  </p>
                  <p className="text-xs md:text-sm font-medium text-gray-700 mt-2">
                    Reason: {apt.reason}
                  </p>
                </div>
                <div className="flex flex-col md:items-end gap-2 w-full md:w-auto border-t md:border-t-0 pt-3 md:pt-0 mt-2 md:mt-0">
                  <div className="flex items-center gap-4 text-xs md:text-sm text-gray-600 bg-gray-50 px-3 py-1.5 rounded-lg w-full md:w-auto justify-center md:justify-start">
                    <span className="flex items-center gap-1">
                      <Calendar size={14} /> {new Date(apt.scheduledAt).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={14} />{' '}
                      {new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}
                    </span>
                  </div>
                  <div className="flex justify-between md:justify-end items-center w-full gap-2">
                    {getStatusBadge(apt.status)}
                    {(apt.status === 'PENDING' || apt.status === 'ASSIGNED' || apt.status === 'ACCEPTED') && (
                      <button
                        onClick={() => handleCancel(apt._id)}
                        disabled={cancellingId === apt._id}
                        className="text-[10px] md:text-xs font-semibold text-red-600 hover:underline"
                      >
                        {cancellingId === apt._id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}