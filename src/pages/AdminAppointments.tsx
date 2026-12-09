import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Loader2, Calendar, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { getAllAppointments } from '../api/admin';
import { updateAppointmentStatus } from '../api/appointments';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-orange-100 text-orange-700',
  ACCEPTED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  ATTENDED: 'bg-blue-100 text-blue-700',
  MISSED: 'bg-gray-100 text-gray-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
};

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => { fetchAppointments(); }, []);

  const fetchAppointments = async () => {
    setIsLoading(true);
    try {
      const data = await getAllAppointments();
      setAppointments(data.appointments || []);
    } catch (error) {
      console.error('Failed to fetch appointments', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await updateAppointmentStatus(id, newStatus);
      setAppointments((prev) =>
        prev.map((apt) => (apt._id === id ? { ...apt, status: newStatus } : apt))
      );
      toast.success(`Appointment ${newStatus.toLowerCase()}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update status');
    }
  };

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">System Appointments</h1>
        <p className="text-sm text-gray-500 mt-1">
          Monitor and manage all appointments across the platform.
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="animate-spin text-mamacare-dark" size={32} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                <tr>
                  <th className="px-4 md:px-6 py-4 font-medium">Patient</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Doctor</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Facility</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Date & Time</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Status</th>
                  <th className="px-4 md:px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {appointments.map((apt) => (
                  <tr key={apt._id} className="hover:bg-gray-50/50">
                    <td className="px-4 md:px-6 py-4 font-medium text-gray-800">
                      {apt.mother?.fullName || 'Unknown'}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-gray-600">
                      {apt.healthcareWorker?.user?.fullName || 'N/A'}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-gray-600">{apt.facility?.name || 'N/A'}</td>
                    <td className="px-4 md:px-6 py-4 text-gray-600 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} />{' '}
                        {new Date(apt.scheduledAt).toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-400 mt-1">
                        <Clock size={12} />{' '}
                        {new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}
                      </div>
                    </td>
                    <td className="px-4 md:px-6 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                          STATUS_STYLES[apt.status] || 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {apt.status}
                      </span>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-right whitespace-nowrap">
                      {apt.status === 'PENDING' ? (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleStatusUpdate(apt._id, 'ACCEPTED')}
                            className="text-green-600 hover:bg-green-50 p-1.5 rounded"
                            title="Approve"
                          >
                            <CheckCircle size={18} />
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(apt._id, 'REJECTED')}
                            className="text-red-600 hover:bg-red-50 p-1.5 rounded"
                            title="Reject"
                          >
                            <XCircle size={18} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!isLoading && appointments.length === 0 && (
          <div className="p-12 text-center text-gray-400 text-sm">No appointments found.</div>
        )}
      </div>
    </div>
  );
}