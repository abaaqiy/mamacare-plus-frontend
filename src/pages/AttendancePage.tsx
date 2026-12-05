import { useState, useEffect } from 'react';
import { Calendar, Clock, Filter, ChevronDown, CheckCircle2, XCircle, Clock3, Loader2, X } from 'lucide-react';
import { getWorkerAppointments, updateAppointmentStatus, markAppointmentMissed, createFollowUp } from '../api/appointments';

export default function AttendancePage() {
  const [records, setRecords] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL');
  
  // Follow-up Modal State
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  
  // FIXED: Changed dueDate to dueAt
  const [followUpForm, setFollowUpForm] = useState({ reason: '', dueAt: '', notes: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchAttendance();
  }, []);

  const fetchAttendance = async () => {
    setIsLoading(true);
    try {
      const data = await getWorkerAppointments();
      // Filter for appointments that are in the past OR have a final status
      const pastAppointments = (data.appointments || []).filter((apt: any) => {
        const isPast = new Date(apt.scheduledAt) < new Date();
        const isFinalStatus = ['COMPLETED', 'MISSED', 'CANCELLED'].includes(apt.status);
        return isPast || isFinalStatus;
      });
      setRecords(pastAppointments);
    } catch (error) {
      console.error("Failed to fetch attendance", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkComplete = async (id: string) => {
    try {
      await updateAppointmentStatus(id, 'COMPLETED');
      setRecords(prev => prev.map(r => r._id === id ? { ...r, status: 'COMPLETED' } : r));
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to mark as complete.");
    }
  };

  const handleMarkMissed = async (id: string) => {
    try {
      await markAppointmentMissed(id, "Mother did not show up.");
      setRecords(prev => prev.map(r => r._id === id ? { ...r, status: 'MISSED' } : r));
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to mark as missed.");
    }
  };

  const openFollowUpModal = (appointment: any) => {
    setSelectedAppointment(appointment);
    setFollowUpForm({ 
      reason: 'Missed appointment follow-up', 
      // FIXED: Changed dueDate to dueAt
      dueAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], 
      notes: '' 
    });
    setIsFollowUpModalOpen(true);
  };

  const handleCreateFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment) return;
    
    // Safely extract the mother ID
    const motherId = selectedAppointment.mother?._id || selectedAppointment.mother;
    
    if (!motherId) {
      alert("Error: Cannot find Mother ID in appointment data.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        motherId: motherId,
        appointmentId: selectedAppointment._id,
        reason: followUpForm.reason,
        dueAt: followUpForm.dueAt, // FIXED: Changed dueDate to dueAt
        notes: followUpForm.notes
      };

      await createFollowUp(payload);
      
      setIsFollowUpModalOpen(false);
      alert("Follow-up created successfully!");
    } catch (error: any) {
      console.error("Follow up error:", error);
      alert(error.response?.data?.message || "Failed to create follow-up.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <span className="flex items-center gap-1.5 text-green-600 bg-green-50 px-2.5 py-1 rounded-full text-xs font-semibold w-fit"><CheckCircle2 size={14} /> Attended</span>;
      case 'MISSED':
        return <span className="flex items-center gap-1.5 text-red-600 bg-red-50 px-2.5 py-1 rounded-full text-xs font-semibold w-fit"><XCircle size={14} /> Missed</span>;
      case 'CANCELLED':
        return <span className="flex items-center gap-1.5 text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full text-xs font-semibold w-fit"><XCircle size={14} /> Cancelled</span>;
      default:
        return <span className="flex items-center gap-1.5 text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full text-xs font-semibold w-fit"><Clock3 size={14} /> Pending</span>;
    }
  };

  const filteredRecords = records.filter(r => {
    if (filterStatus === 'ALL') return true;
    return r.status === filterStatus;
  });

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Attendance Management</h1>
        <p className="text-sm text-gray-500 mt-1">Track and manage mother's attendance</p>
      </div>

      {/* Filters Bar */}
      <div className="flex gap-4 items-center bg-white p-4 rounded-xl shadow-sm border border-gray-200">
        <div className="relative w-48">
          <select 
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full pl-4 pr-10 py-2 border border-gray-300 rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-mamacare-dark bg-white text-sm text-gray-700"
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">Attended</option>
            <option value="MISSED">Missed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="CONFIRMED">Pending</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
        </div>
        <button onClick={fetchAttendance} className="ml-auto flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors">
          <Filter size={16} /> Refresh
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {isLoading ? (
           <div className="p-12 flex justify-center text-mamacare-dark"><Loader2 className="animate-spin" size={32} /></div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-sm border-b border-gray-200">
                <th className="px-6 py-4 font-medium">Mother</th>
                <th className="px-6 py-4 font-medium">Date & Time</th>
                <th className="px-6 py-4 font-medium">Reason</th>
                <th className="px-6 py-4 font-medium">Attendance Status</th>
                <th className="px-6 py-4 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRecords.map((record) => (
                <tr key={record._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-mamacare-bg text-mamacare-dark flex items-center justify-center font-bold">
                      {(record.mother?.fullName || 'M').charAt(0)}
                    </div>
                    <span className="font-medium text-gray-800">{record.mother?.fullName || 'Unknown'}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    <div className="flex items-center gap-2"><Calendar size={14} /> {new Date(record.scheduledAt).toLocaleDateString()}</div>
                    <div className="flex items-center gap-2 mt-1 text-gray-400"><Clock size={14} /> {new Date(record.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{record.reason}</td>
                  <td className="px-6 py-4">{getStatusBadge(record.status)}</td>
                  <td className="px-6 py-4">
                    {/* Action Buttons */}
                    {record.status === 'CONFIRMED' && (
                      <div className="flex gap-2">
                        <button onClick={() => handleMarkComplete(record._id)} className="px-3 py-1 bg-green-50 text-green-700 text-xs font-semibold rounded hover:bg-green-100">Mark Attended</button>
                        <button onClick={() => handleMarkMissed(record._id)} className="px-3 py-1 bg-red-50 text-red-700 text-xs font-semibold rounded hover:bg-red-100">Mark Missed</button>
                      </div>
                    )}
                    {record.status === 'MISSED' && (
                      <button onClick={() => openFollowUpModal(record)} className="text-sm text-orange-600 font-semibold hover:underline">Follow Up</button>
                    )}
                    {(record.status === 'COMPLETED' || record.status === 'CANCELLED') && (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!isLoading && filteredRecords.length === 0 && (
          <div className="p-8 text-center text-gray-500">No attendance records found.</div>
        )}
      </div>

      {/* Follow-up Modal */}
      {isFollowUpModalOpen && selectedAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsFollowUpModalOpen(false)}></div>
          
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-800">Create Follow-up</h2>
              <button onClick={() => setIsFollowUpModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
            </div>
            
            <form onSubmit={handleCreateFollowUp} className="p-6 space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-4">Creating a follow-up for <strong className="text-gray-800">{selectedAppointment.mother?.fullName}</strong>.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                <input 
                  type="text" 
                  value={followUpForm.reason} 
                  onChange={(e) => setFollowUpForm({...followUpForm, reason: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" 
                  required 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Follow-up Due Date</label>
                <input 
                  type="date" 
                  value={followUpForm.dueAt} // FIXED: Changed dueDate to dueAt
                  onChange={(e) => setFollowUpForm({...followUpForm, dueAt: e.target.value})} // FIXED: Changed dueDate to dueAt
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" 
                  required 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea 
                  value={followUpForm.notes} 
                  onChange={(e) => setFollowUpForm({...followUpForm, notes: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" 
                  rows={3}
                  placeholder="Enter any notes for this follow-up..."
                ></textarea>
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsFollowUpModalOpen(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="flex-1 px-4 py-2 bg-mamacare-dark text-white rounded-lg font-medium hover:bg-mamacare-dark/90 disabled:opacity-50">
                  {isSubmitting ? 'Saving...' : 'Save Follow-up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}