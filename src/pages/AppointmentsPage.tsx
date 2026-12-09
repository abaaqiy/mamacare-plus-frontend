import { useState, useEffect } from 'react';
import { Calendar, Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner'; // <-- IMPORT
import { getWorkerAppointments, updateAppointmentStatus } from '../api/appointments';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'requests' | 'schedule'>('requests');

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    setIsLoading(true);
    try {
      const data = await getWorkerAppointments();
      setAppointments(data.appointments || []);
    } catch (error) {
      console.error("Failed to fetch appointments", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await updateAppointmentStatus(id, newStatus);
      setAppointments(prev => prev.map(apt => apt._id === id ? { ...apt, status: newStatus } : apt));
      if (newStatus === 'ACCEPTED') {
        toast.success("Accepted! A chat room and email confirmation have been sent."); // <-- TOAST
      } else {
        toast.success(`Appointment marked as ${newStatus.toLowerCase()}`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update status"); // <-- TOAST
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PENDING: 'bg-orange-100 text-orange-700',
      ACCEPTED: 'bg-green-100 text-green-700',
      REJECTED: 'bg-red-100 text-red-700',
      ATTENDED: 'bg-blue-100 text-blue-700',
      MISSED: 'bg-gray-100 text-gray-700',
    };
    return <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${styles[status] || 'bg-gray-100'}`}>{status}</span>;
  };

  const requests = appointments.filter(a => a.status === 'PENDING');
  const schedule = appointments.filter(a => ['ACCEPTED', 'ATTENDED', 'MISSED'].includes(a.status));
  const displayedList = activeTab === 'requests' ? requests : schedule;

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Appointment Management</h1>
        <p className="text-sm text-gray-500 mt-1">Review patient requests and manage your schedule.</p>
      </div>

      <div className="flex gap-4 border-b border-gray-200">
        <button onClick={() => setActiveTab('requests')} className={`pb-3 px-1 font-medium text-sm border-b-2 ${activeTab === 'requests' ? 'border-mamacare-dark text-mamacare-dark' : 'border-transparent text-gray-500'}`}>
          Pending Requests ({requests.length})
        </button>
        <button onClick={() => setActiveTab('schedule')} className={`pb-3 px-1 font-medium text-sm border-b-2 ${activeTab === 'schedule' ? 'border-mamacare-dark text-mamacare-dark' : 'border-transparent text-gray-500'}`}>
          My Schedule
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div>
        ) : displayedList.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            {activeTab === 'requests' ? 'No pending appointment requests.' : 'No upcoming appointments in your schedule.'}
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 font-medium">Patient</th>
                <th className="px-6 py-4 font-medium">Date & Time</th>
                <th className="px-6 py-4 font-medium">Reason</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {displayedList.map((apt) => (
                <tr key={apt._id} className="hover:bg-gray-50/50">
                  <td className="px-6 py-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark font-bold text-xs">
                      {apt.mother?.fullName?.charAt(0) || 'P'}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{apt.mother?.fullName || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{apt.mother?.phone || 'No phone'}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    <div className="flex items-center gap-2"><Calendar size={14} /> {new Date(apt.scheduledAt).toLocaleDateString()}</div>
                    <div className="flex items-center gap-2 mt-1 text-gray-400"><Clock size={14} /> {new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}</div>
                  </td>
                  <td className="px-6 py-4 text-gray-600 max-w-xs truncate">{apt.reason}</td>
                  <td className="px-6 py-4">{getStatusBadge(apt.status)}</td>
                  <td className="px-6 py-4 text-right">
                    {apt.status === 'PENDING' && (
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleStatusUpdate(apt._id, 'ACCEPTED')} className="flex items-center gap-1 bg-green-50 text-green-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-green-100"><CheckCircle size={14} /> Accept</button>
                        <button onClick={() => handleStatusUpdate(apt._id, 'REJECTED')} className="flex items-center gap-1 bg-red-50 text-red-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100"><XCircle size={14} /> Reject</button>
                      </div>
                    )}
                    {apt.status === 'ACCEPTED' && (
                      <div className="flex justify-end gap-2">
                         <button onClick={() => handleStatusUpdate(apt._id, 'ATTENDED')} className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg font-bold hover:bg-blue-100">Attended</button>
                         <button onClick={() => handleStatusUpdate(apt._id, 'MISSED')} className="text-xs bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg font-bold hover:bg-gray-200">Missed</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}