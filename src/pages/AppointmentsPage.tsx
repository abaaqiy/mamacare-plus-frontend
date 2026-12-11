import { useState, useEffect } from 'react';
import { Calendar, Clock, CheckCircle, XCircle, Loader2, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { getWorkerAppointments, updateAppointmentStatus } from '../api/appointments';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Modals state
  const [, setIsRecordModalOpen] = useState(false);
  const [, setSelectedPatient] = useState<any>(null);
  const [] = useState(false);
  const [, setRecordForm] = useState({ bloodPressure: '', weight: '', temperature: '', fetalHeartRate: '', gestationalAge: '', clinicalNotes: '', nextVisitDate: '' });

  const [, setIsFollowUpModalOpen] = useState(false);
  const [, setFollowUpPatient] = useState<any>(null);
  const [] = useState(false);
  const [, setFollowUpForm] = useState({ reason: '', dueAt: '', notes: '' });

  useEffect(() => { fetchAppointments(); }, []);

  const fetchAppointments = async () => {
    setIsLoading(true);
    try {
      const data = await getWorkerAppointments();
      setAppointments(data.appointments || []);
    } catch (error) { console.error(error); } finally { setIsLoading(false); }
  };

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await updateAppointmentStatus(id, newStatus);
      setAppointments((prev) => prev.map((apt) => (apt._id === id ? { ...apt, status: newStatus } : apt)));
      toast.success(newStatus === 'ACCEPTED' ? 'Accepted! Chat opened.' : `Marked as ${newStatus.toLowerCase()}`);
    } catch (error: any) { toast.error(error.response?.data?.message || 'Failed to update'); }
  };

  const openRecordModal = (apt: any) => {
    setSelectedPatient(apt);
    setRecordForm({ bloodPressure: '', weight: '', temperature: '', fetalHeartRate: '', gestationalAge: '', clinicalNotes: '', nextVisitDate: '' });
    setIsRecordModalOpen(true);
  };


  const openFollowUpModal = (apt: any) => {
    setFollowUpPatient(apt); setFollowUpForm({ reason: '', dueAt: '', notes: '' }); setIsFollowUpModalOpen(true);
  };


  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = { 
      ASSIGNED: 'bg-purple-100 text-purple-700',
      ACCEPTED: 'bg-green-100 text-green-700', 
      REJECTED: 'bg-red-100 text-red-700', 
      ATTENDED: 'bg-blue-100 text-blue-700', 
      MISSED: 'bg-gray-100 text-gray-700', 
      CANCELLED: 'bg-gray-100 text-gray-700' 
    };
    return <span className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${styles[status] || 'bg-gray-100'}`}>{status}</span>;
  };


  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">My Appointments</h1>
        <p className="text-sm text-gray-500 mt-1">Appointments assigned to you by your facility.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div>
        ) : appointments.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No appointments assigned to you yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                <tr>
                  <th className="px-4 md:px-6 py-4 font-medium">Patient</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Date & Time</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Reason</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Status</th>
                  <th className="px-4 md:px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {appointments.map((apt) => (
                  <tr key={apt._id} className="hover:bg-gray-50/50">
                    <td className="px-4 md:px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark font-bold text-xs shrink-0">{apt.mother?.fullName?.charAt(0) || 'P'}</div>
                        <div className="min-w-0"><p className="font-semibold text-gray-800 truncate">{apt.mother?.fullName || 'Unknown'}</p><p className="text-xs text-gray-500 truncate">{apt.mother?.phone || 'No phone'}</p></div>
                      </div>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-gray-600 whitespace-nowrap">
                      <div className="flex items-center gap-2"><Calendar size={14} /> {new Date(apt.scheduledAt).toLocaleDateString()}</div>
                      <div className="flex items-center gap-2 mt-1 text-gray-400"><Clock size={14} /> {new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}</div>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-gray-600 max-w-xs truncate">{apt.reason}</td>
                    <td className="px-4 md:px-6 py-4">{getStatusBadge(apt.status)}</td>
                    <td className="px-4 md:px-6 py-4 text-right whitespace-nowrap">
                      {apt.status === 'ASSIGNED' && (
                        <div className="flex justify-end gap-2">
                          <button onClick={() => handleStatusUpdate(apt._id, 'ACCEPTED')} className="flex items-center gap-1 bg-green-50 text-green-700 px-2 md:px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-green-100"><CheckCircle size={14} /> Accept</button>
                          <button onClick={() => handleStatusUpdate(apt._id, 'REJECTED')} className="flex items-center gap-1 bg-red-50 text-red-700 px-2 md:px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100"><XCircle size={14} /> Reject</button>
                        </div>
                      )}
                      {apt.status === 'ACCEPTED' && (
                        <div className="flex justify-end gap-2">
                          <button onClick={() => handleStatusUpdate(apt._id, 'ATTENDED')} className="text-xs bg-blue-50 text-blue-600 px-2 md:px-3 py-1.5 rounded-lg font-bold hover:bg-blue-100">Attended</button>
                          <button onClick={() => handleStatusUpdate(apt._id, 'MISSED')} className="text-xs bg-gray-100 text-gray-700 px-2 md:px-3 py-1.5 rounded-lg font-bold hover:bg-gray-200">Missed</button>
                        </div>
                      )}
                      {apt.status === 'ATTENDED' && (
                        <button onClick={() => openRecordModal(apt)} className="text-xs bg-purple-50 text-purple-600 px-3 py-1.5 rounded-lg font-bold hover:bg-purple-100 inline-flex items-center gap-1"><FileText size={14} /> Add Record</button>
                      )}
                      {apt.status === 'MISSED' && (
                        <button onClick={() => openFollowUpModal(apt)} className="text-xs bg-orange-50 text-orange-600 px-3 py-1.5 rounded-lg font-bold hover:bg-orange-100 inline-flex items-center gap-1"><Calendar size={14} /> Follow-up</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODALS (Same as before, keep the code you already have for Record and Follow-up) */}
    </div>
  );
}