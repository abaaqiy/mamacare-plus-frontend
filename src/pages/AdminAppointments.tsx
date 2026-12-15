import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Loader2, Calendar, Clock, UserCheck } from 'lucide-react';
import { getAllAppointments } from '../api/admin';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-orange-100 text-orange-700',
  ASSIGNED: 'bg-purple-100 text-purple-700',
  ACCEPTED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  ATTENDED: 'bg-blue-100 text-blue-700',
  MISSED: 'bg-gray-100 text-gray-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
};

export default function AdminAppointments() {
  const location = useLocation();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const searchQuery = (new URLSearchParams(location.search).get('search') || '').toLowerCase();

  useEffect(() => {
    fetchAppointments();
  }, []);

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

  // ---------- SEARCH FILTER ----------
  const filteredAppointments = appointments.filter((apt) => {
    if (!searchQuery) return true;
    return (
      (apt.mother?.fullName || '').toLowerCase().includes(searchQuery) ||
      (apt.healthcareWorker?.user?.fullName || '').toLowerCase().includes(searchQuery) ||
      (apt.facility?.name || '').toLowerCase().includes(searchQuery) ||
      (apt.reason || '').toLowerCase().includes(searchQuery) ||
      (apt.status || '').toLowerCase().includes(searchQuery)
    );
  });

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">System Appointments</h1>
        <p className="text-sm text-gray-500 mt-1">
          Monitor all appointments across the platform.
        </p>
      </div>

      {searchQuery && (
        <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg text-sm font-medium flex justify-between items-center">
          <span>Showing results for "{searchQuery}"</span>
          <button
            onClick={() => window.history.replaceState({}, '', location.pathname)}
            className="text-xs underline"
          >
            Clear
          </button>
        </div>
      )}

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
                  <th className="px-4 md:px-6 py-4 font-medium">Date &amp; Time</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredAppointments.map((apt) => (
                  <tr key={apt._id} className="hover:bg-gray-50/50">
                    <td className="px-4 md:px-6 py-4 font-medium text-gray-800">
                      {apt.mother?.fullName || 'Unknown'}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-gray-600">
                      {apt.healthcareWorker?.user?.fullName
                        ? `Dr. ${apt.healthcareWorker.user.fullName}`
                        : <span className="text-gray-400 italic">Not assigned</span>}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-gray-600">
                      {apt.facility?.name || 'N/A'}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-gray-600 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} />{' '}
                        {new Date(apt.scheduledAt).toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-400 mt-1">
                        <Clock size={12} />{' '}
                        {new Date(apt.scheduledAt).toLocaleTimeString([], {
                          timeStyle: 'short',
                        })}
                      </div>
                    </td>
                    <td className="px-4 md:px-6 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 ${
                          STATUS_STYLES[apt.status] || 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {apt.status === 'ASSIGNED' && <UserCheck size={12} />}
                        {apt.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredAppointments.length === 0 && (
              <div className="p-12 text-center text-gray-400 text-sm">
                {searchQuery ? 'No appointments match your search.' : 'No appointments found.'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}