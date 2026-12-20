import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, User, Calendar, Clock, Building2, ListChecks, Loader2 } from 'lucide-react';
import axiosClient from '../api/axiosClient';

export default function BookingConfirmedPage() {
  const navigate = useNavigate();
  const { appointmentId } = useParams();
  const [appointment, setAppointment] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAppointment = async () => {
      setIsLoading(true);
      try {
        const res = await axiosClient.get('/appointments/my-appointments');
        const found = (res.data.appointments || []).find((a: any) => a._id === appointmentId);
        setAppointment(found || null);
      } catch (err) {
        console.error('Failed to load appointment:', err);
      } finally {
        setIsLoading(false);
      }
    };
    if (appointmentId) fetchAppointment();
  }, [appointmentId]);

  if (isLoading) {
    return (
      <div className="max-w-[1100px] mx-auto p-12 flex justify-center">
        <Loader2 className="animate-spin text-[#00765d]" size={32} />
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="max-w-[1100px] mx-auto">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Appointment not found</h2>
          <p className="text-sm text-gray-500 mb-6">
            We couldn't find the details for this booking. It may have been cancelled or the link is invalid.
          </p>
          <button
            onClick={() => navigate('/patient/dashboard')}
            className="bg-[#00765d] text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-[#00654f]"
          >
            Back to dashboard
          </button>
        </div>
      </div>
    );
  }

  const reference = `MC-${appointment._id.substring(0, 4).toUpperCase()}`;
  const formattedDate = new Date(appointment.scheduledAt).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  const formattedTime = new Date(appointment.scheduledAt).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
  const doctorName = appointment.healthcareWorker?.user?.fullName
    ? `Dr. ${appointment.healthcareWorker.user.fullName}`
    : appointment.healthcareWorker?.user?.fullName || null;
  const reason = appointment.reason || '';
  const typeMatch = reason.split('—')[0].trim();
  const appointmentType = typeMatch || 'General Consultation';

  return (
    <div className="max-w-[1100px] mx-auto space-y-6">
      <button
        onClick={() => navigate('/patient/dashboard')}
        className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={16} /> Back to dashboard
      </button>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 w-full max-w-xl mx-auto p-6 md:p-8">
        <div className="flex justify-center mb-4">
          <div className="w-20 h-20 rounded-full border-4 border-[#00765d] flex items-center justify-center">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#00765d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-center text-[#00765d] mb-2">Booking confirmed!</h1>
        <p className="text-center text-sm font-semibold text-gray-800 mb-1">
          Your appointment has been successfully booked
        </p>
        <p className="text-center text-xs text-gray-500 mb-6">
          We've reserved your appointment. Here are your booking details.
        </p>

        <div className="bg-[#00765d] text-white rounded-xl p-5">
          <h2 className="text-lg font-bold mb-4">Appointment details</h2>
          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <User size={18} className="mt-0.5 shrink-0 opacity-90" />
              <div>
                <p className="text-[11px] uppercase tracking-wide opacity-75">Healthcare professional</p>
                <p className="font-semibold">{doctorName || 'Awaiting doctor assignment'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar size={18} className="mt-0.5 shrink-0 opacity-90" />
              <div>
                <p className="text-[11px] uppercase tracking-wide opacity-75">Date</p>
                <p className="font-semibold">{formattedDate}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock size={18} className="mt-0.5 shrink-0 opacity-90" />
              <div>
                <p className="text-[11px] uppercase tracking-wide opacity-75">Time</p>
                <p className="font-semibold">{formattedTime}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Building2 size={18} className="mt-0.5 shrink-0 opacity-90" />
              <div>
                <p className="text-[11px] uppercase tracking-wide opacity-75">Hospital</p>
                <p className="font-semibold">{appointment.facility?.name || 'MamaCare Clinic'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ListChecks size={18} className="mt-0.5 shrink-0 opacity-90" />
              <div>
                <p className="text-[11px] uppercase tracking-wide opacity-75">Appointment type</p>
                <p className="font-semibold">{appointmentType}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/25 mt-5 pt-4 flex items-center justify-between text-xs">
            <span className="opacity-85">Booking reference</span>
            <span className="font-mono font-semibold">{reference}</span>
          </div>
        </div>

        <div className="flex gap-3 mt-5">
          <button
            onClick={() => navigate('/patient/dashboard')}
            className="flex-1 border border-[#00765d] text-[#00765d] font-semibold py-2.5 rounded-lg hover:bg-[#00765d]/5"
          >
            Dashboard
          </button>
          <button
            onClick={() => navigate('/patient/messages')}
            className="flex-1 bg-[#00765d] text-white font-semibold py-2.5 rounded-lg hover:bg-[#00654f]"
          >
            Messages
          </button>
        </div>
      </div>
    </div>
  );
}