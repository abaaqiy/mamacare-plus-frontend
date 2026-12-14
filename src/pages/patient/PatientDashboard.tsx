import { useState, useEffect } from 'react';
import { Calendar, Clock, Loader2, ArrowRight, UserCheck, Stethoscope, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import axiosClient from '../../api/axiosClient';
import { cancelAppointment, getMotherFollowUps } from '../../api/appointments';

export default function PatientDashboard() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptRes, fuRes] = await Promise.all([
          axiosClient.get('/appointments/my-appointments'),
          getMotherFollowUps(),
        ]);
        setAppointments(apptRes.data.appointments || []);
        setFollowUps(fuRes.data.followUps || []);
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
        toast.error('Could not load dashboard data.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleCancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    setCancellingId(id);
    try {
      await cancelAppointment(id);
      setAppointments((prev) => prev.map((a) => (a._id === id ? { ...a, status: 'CANCELLED' } : a)));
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
        return <span className="bg-purple-100 text-purple-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap flex items-center gap-1"><UserCheck size={12} /> Doctor Assigned</span>;
      case 'ACCEPTED':
        return <span className="bg-green-100 text-green-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap">Confirmed</span>;
      case 'REJECTED':
        return <span className="bg-red-100 text-red-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap">Rejected</span>;
      case 'CANCELLED':
        return <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold whitespace-nowrap">Cancelled</span>;
      default:
        return <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md text-[10px] md:text-xs font-bold">{status}</span>;
    }
  };

  const pendingFollowUps = followUps.filter((f) => f.status === 'PENDING');

  const getDoctorName = (apt: any) => {
    if (apt.healthcareWorker?.user?.fullName) {
      return `Dr. ${apt.healthcareWorker.user.fullName}`;
    }
    return 'Awaiting Doctor Assignment';
  };

  // --- WHATSAPP HANDLER ---
  const handleWhatsApp = (apt: any) => {
    const phone = apt.healthcareWorker?.user?.phone;
    if (!phone) {
      toast.error('This doctor has no phone number on file.');
      return;
    }

    // Strip any non-digit characters (keep leading +)
    const cleanPhone = String(phone).replace(/[^\d+]/g, '');

    const doctorName = apt.healthcareWorker?.user?.fullName || 'Doctor';
    const facilityName = apt.facility?.name || 'MamaCare Clinic';
    const dateStr = apt.scheduledAt
      ? new Date(apt.scheduledAt).toLocaleDateString()
      : '';

    const message = encodeURIComponent(
      `Hello Dr. ${doctorName}, this is a message from MamaCare+. I have an appointment at ${facilityName}${dateStr ? ` on ${dateStr}` : ''} and would like to ask a question.`
    );

    const url = `https://wa.me/${cleanPhone}?text=${message}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // --- WHEN TO SHOW THE WHATSAPP BUTTON ---
  const canWhatsApp = (apt: any) => {
    const status = apt.status;
    const doctorAssigned = !!apt.healthcareWorker;
    const doctorHasPhone = !!apt.healthcareWorker?.user?.phone;
    return doctorAssigned && doctorHasPhone && ['ASSIGNED', 'ACCEPTED', 'ATTENDED'].includes(status);
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-800">My Dashboard</h1>
          <p className="text-xs md:text-sm text-gray-500 mt-1">Manage your appointments and records.</p>
        </div>
        <Link
          to="/patient/book"
          className="w-full md:w-auto bg-mamacare-dark text-white px-5 py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 hover:bg-mamacare-dark/90 transition-colors"
        >
          Book Appointment <ArrowRight size={16} />
        </Link>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 md:p-6">
        <h2 className="text-base md:text-lg font-bold text-gray-800 mb-4">My Appointments</h2>

        {isLoading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="animate-spin text-mamacare-dark" />
          </div>
        ) : appointments.length === 0 ? (
          <div className="p-8 text-center text-gray-500 text-sm">You have no appointments yet.</div>
        ) : (
          <div className="space-y-4">
            {appointments.map((apt) => (
              <div
                key={apt._id}
                className="border border-gray-100 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md transition-shadow"
              >
                {/* Doctor & Facility Info */}
                <div className="w-full md:w-auto">
                  <h3 className={`font-bold text-sm md:text-base flex items-center gap-2 ${apt.healthcareWorker ? 'text-gray-900' : 'text-gray-500'}`}>
                    {!apt.healthcareWorker && <Stethoscope size={16} />}
                    {getDoctorName(apt)}
                  </h3>
                  <p className="text-xs md:text-sm text-gray-500">{apt.facility?.name || 'MamaCare Clinic'}</p>
                  <p className="text-xs md:text-sm font-medium text-gray-700 mt-2">Reason: {apt.reason}</p>
                </div>

                {/* Time & Status */}
                <div className="flex flex-col md:items-end gap-2 w-full md:w-auto border-t md:border-t-0 pt-3 md:pt-0 mt-2 md:mt-0">
                  <div className="flex items-center gap-4 text-xs md:text-sm text-gray-600 bg-gray-50 px-3 py-1.5 rounded-lg w-full md:w-auto justify-center md:justify-start">
                    <span className="flex items-center gap-1">
                      <Calendar size={14} /> {new Date(apt.scheduledAt).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={14} /> {new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}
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

                  {/* WHATSAPP BUTTON */}
                  {canWhatsApp(apt) && (
                    <button
                      onClick={() => handleWhatsApp(apt)}
                      className="w-full md:w-auto mt-1 bg-[#25D366] hover:bg-[#1ebe5a] text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                      title="Open WhatsApp chat with your doctor"
                    >
                      <MessageCircle size={14} /> Chat on WhatsApp
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {!isLoading && pendingFollowUps.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 md:p-6">
          <h2 className="text-base md:text-lg font-bold text-amber-900 mb-4">Doctor Reminders</h2>
          <div className="space-y-3">
            {pendingFollowUps.map((f) => (
              <div
                key={f._id}
                className="bg-white border border-amber-100 rounded-xl p-4 flex flex-col md:flex-row justify-between gap-2"
              >
                <div>
                  <p className="font-semibold text-sm md:text-base text-gray-800">
                    Dr. {f.healthcareWorker?.user?.fullName || 'Doctor'}
                  </p>
                  <p className="text-xs md:text-sm text-gray-600 mt-1">{f.reason}</p>
                  {f.notes && <p className="text-xs text-gray-500 mt-1 italic">{f.notes}</p>}
                </div>
                <div className="text-xs md:text-sm text-amber-800 font-medium md:text-right whitespace-nowrap mt-2 md:mt-0 bg-amber-100 md:bg-transparent p-2 md:p-0 rounded-md">
                  Due {new Date(f.dueAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}