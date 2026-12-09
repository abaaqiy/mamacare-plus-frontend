import { useState, useEffect } from 'react';
import { Calendar, Clock, Loader2, ArrowRight } from 'lucide-react';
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
        setFollowUps(fuRes.followUps || []);
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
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
        return (
          <span className="bg-orange-100 text-orange-700 px-2.5 py-1 rounded-md text-xs font-bold">
            Awaiting Doctor Approval
          </span>
        );
      case 'ACCEPTED':
        return (
          <span className="bg-green-100 text-green-700 px-2.5 py-1 rounded-md text-xs font-bold">
            Confirmed
          </span>
        );
      case 'REJECTED':
        return (
          <span className="bg-red-100 text-red-700 px-2.5 py-1 rounded-md text-xs font-bold">
            Rejected
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md text-xs font-bold">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md text-xs font-bold">
            {status}
          </span>
        );
    }
  };

  const pendingFollowUps = followUps.filter((f) => f.status === 'PENDING');

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Health Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your appointments and health records.
          </p>
        </div>
        <Link
          to="/patient/find-doctor"
          className="bg-mamacare-dark text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 transition-colors"
        >
          Book New Appointment <ArrowRight size={18} />
        </Link>
      </div>

      {/* Appointments */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4">My Appointments</h2>

        {isLoading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="animate-spin text-mamacare-dark" />
          </div>
        ) : appointments.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            You have no appointments yet. Book one to get started!
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map((apt) => (
              <div
                key={apt._id}
                className="border border-gray-100 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md transition-shadow"
              >
                <div>
                  <h3 className="font-bold text-gray-900">
                    Dr. {apt.healthcareWorker?.user?.fullName || 'Doctor'}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {apt.facility?.name || 'MamaCare Clinic'}
                  </p>
                  <p className="text-sm font-medium text-gray-700 mt-2">
                    Reason: {apt.reason}
                  </p>
                </div>
                <div className="flex flex-col md:items-end gap-2">
                  <div className="flex items-center gap-4 text-sm text-gray-600 bg-gray-50 px-3 py-1.5 rounded-lg">
                    <span className="flex items-center gap-1">
                      <Calendar size={14} /> {new Date(apt.scheduledAt).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={14} />{' '}
                      {new Date(apt.scheduledAt).toLocaleTimeString([], {
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  {getStatusBadge(apt.status)}
                  {(apt.status === 'PENDING' || apt.status === 'ACCEPTED') && (
                    <button
                      onClick={() => handleCancel(apt._id)}
                      disabled={cancellingId === apt._id}
                      className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline disabled:opacity-50"
                    >
                      {cancellingId === apt._id ? 'Cancelling…' : 'Cancel Appointment'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Doctor Reminders (Follow-ups) */}
      {!isLoading && pendingFollowUps.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-amber-900 mb-4">Doctor Reminders</h2>
          <div className="space-y-3">
            {pendingFollowUps.map((f) => (
              <div
                key={f._id}
                className="bg-white border border-amber-100 rounded-xl p-4 flex flex-col md:flex-row justify-between gap-2"
              >
                <div>
                  <p className="font-semibold text-gray-800">
                    Dr. {f.healthcareWorker?.user?.fullName || 'Doctor'} —{' '}
                    {f.healthcareWorker?.professionalRole || 'Care Provider'}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">{f.reason}</p>
                  {f.notes && (
                    <p className="text-xs text-gray-500 mt-1 italic">{f.notes}</p>
                  )}
                </div>
                <div className="text-sm text-amber-800 font-medium md:text-right whitespace-nowrap">
                  Due{' '}
                  {new Date(f.dueAt).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-amber-700 mt-4">
            Book a new appointment when you're ready —{' '}
            <Link to="/patient/find-doctor" className="underline font-medium">
              Find a Doctor
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}