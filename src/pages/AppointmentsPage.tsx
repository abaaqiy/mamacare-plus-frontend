import { useState, useEffect } from 'react';
import { Calendar, Plus, Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { getWorkerAppointments, updateAppointmentStatus, getMyMothers } from '../api/appointments';
import axiosClient from '../api/axiosClient';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [mothers, setMothers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);
  const [isBookingPanelOpen, setIsBookingPanelOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'requests'>('all');

  const [formData, setFormData] = useState({
    motherId: '',
    date: '',
    time: '',
    reason: ''
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    fetchAppointments();
    fetchMothers();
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

  const fetchMothers = async () => {
    try {
      const data = await getMyMothers();
      setMothers(data.mothers || []); 
    } catch (error) {
      console.error("Failed to fetch mothers", error);
    }
  };

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    if (!id) {
      alert("Error: Appointment ID is missing.");
      return;
    }
    
    try {
      await updateAppointmentStatus(id, newStatus);
      setAppointments(prev => 
        prev.map(apt => 
          (apt._id === id || apt.id === id) ? { ...apt, status: newStatus } : apt
        )
      );
    } catch (error: any) {
      console.error("Failed to update status:", error);
      alert(error.response?.data?.message || "Failed to update status.");
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    
    if (!formData.motherId || !formData.date || !formData.time || !formData.reason) {
      setFormError('Please fill in all fields.');
      return;
    }

    setIsBooking(true);
    try {
      const scheduledAt = new Date(`${formData.date}T${formData.time}`).toISOString();
      
      await axiosClient.post('/appointments/worker-schedule', {
        motherId: formData.motherId,
        scheduledAt: scheduledAt,
        reason: formData.reason
      });
      
      setFormData({ motherId: '', date: '', time: '', reason: '' });
      setIsBookingPanelOpen(false);
      fetchAppointments();
    } catch (error: any) {
      setFormError(error.response?.data?.message || 'Failed to book appointment.');
    } finally {
      setIsBooking(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      CONFIRMED: 'bg-green-100 text-green-700', 
      REQUESTED: 'bg-orange-100 text-orange-700',
      PENDING: 'bg-orange-100 text-orange-700', 
      COMPLETED: 'bg-blue-100 text-blue-700',
      CANCELLED: 'bg-red-100 text-red-700', 
      REJECTED: 'bg-gray-100 text-gray-700',
      MISSED: 'bg-red-100 text-red-700',
    };
    return <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${styles[status] || styles.PENDING}`}>{status}</span>;
  };

  const filteredAppointments = appointments.filter(apt => {
    if (activeTab === 'requests') return apt.status === 'REQUESTED' || apt.status === 'PENDING';
    return true;
  });

  return (
    <div className="space-y-6 relative h-full">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Appointment Management</h1>
          <p className="text-sm text-gray-500 mt-1">Schedule and manage mother's appointments</p>
        </div>
        <button onClick={() => setIsBookingPanelOpen(true)} className="bg-mamacare-dark text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors shadow-sm">
          <Plus size={18} /> Book Appointment
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-gray-200">
        <button onClick={() => setActiveTab('all')} className={`pb-3 px-1 font-medium text-sm border-b-2 ${activeTab === 'all' ? 'border-mamacare-dark text-mamacare-dark' : 'border-transparent text-gray-500'}`}>All Appointments</button>
        <button onClick={() => setActiveTab('requests')} className={`pb-3 px-1 font-medium text-sm border-b-2 ${activeTab === 'requests' ? 'border-mamacare-dark text-mamacare-dark' : 'border-transparent text-gray-500'}`}>Pending Requests</button>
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
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredAppointments.map((apt) => (
                <tr key={apt._id || apt.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-mamacare-bg text-mamacare-dark flex items-center justify-center font-bold">
                      {(apt.mother?.fullName || 'M').charAt(0)}
                    </div>
                    <div>
                      <span className="font-medium text-gray-800 block">{apt.mother?.fullName || 'Unknown Mother'}</span>
                      <span className="text-xs text-gray-500">{apt.mother?.phone || 'No phone'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    <div className="flex items-center gap-2"><Calendar size={14} /> {new Date(apt.scheduledAt).toLocaleDateString()}</div>
                    <div className="flex items-center gap-2 mt-1 text-gray-400"><Clock size={14} /> {new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">{apt.reason}</td>
                  <td className="px-6 py-4">{getStatusBadge(apt.status)}</td>
                  <td className="px-6 py-4">
                    {(apt.status === 'REQUESTED' || apt.status === 'PENDING') && apt.initiatedBy === 'MOTHER' ? (
                      <div className="flex gap-2">
                        <button onClick={() => handleStatusUpdate(apt._id || apt.id, 'CONFIRMED')} className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors" title="Confirm">
                          <CheckCircle size={18} />
                        </button>
                        <button onClick={() => handleStatusUpdate(apt._id || apt.id, 'REJECTED')} className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors" title="Reject">
                          <XCircle size={18} />
                        </button>
                      </div>
                    ) : apt.status === 'REQUESTED' ? (
                      <span className="text-xs text-orange-500 font-medium">Awaiting Mother</span>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!isLoading && filteredAppointments.length === 0 && (
          <div className="p-12 text-center text-gray-500 flex flex-col items-center">
            <Calendar size={48} className="text-gray-300 mb-4" />
            <p>No appointments found.</p>
          </div>
        )}
      </div>

      {/* Slide-out Booking Panel */}
      {isBookingPanelOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setIsBookingPanelOpen(false)}></div>
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-in">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-800">Book Appointment</h2>
              <button onClick={() => setIsBookingPanelOpen(false)} className="text-gray-400 hover:text-gray-600"><XCircle size={24} /></button>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto">
              {formError && <div className="mb-4 p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm">{formError}</div>}
              
              <form onSubmit={handleBookAppointment} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Mother</label>
                  <select value={formData.motherId} onChange={(e) => setFormData({...formData, motherId: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mamacare-dark focus:outline-none bg-white">
                    <option value="">Select a patient...</option>
                    {mothers.map(m => (
                      <option key={m._id} value={m._id}>{m.fullName}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                    <input type="date" value={formData.date} onChange={(e) => setFormData({...formData, date: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mamacare-dark focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
                    <input type="time" value={formData.time} onChange={(e) => setFormData({...formData, time: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mamacare-dark focus:outline-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Visit</label>
                  <textarea value={formData.reason} onChange={(e) => setFormData({...formData, reason: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mamacare-dark focus:outline-none" rows={3} placeholder="Routine checkup..."></textarea>
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t border-gray-200 bg-gray-50 flex gap-3">
              <button onClick={() => setIsBookingPanelOpen(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-100">Cancel</button>
              <button onClick={handleBookAppointment} disabled={isBooking} className="flex-1 px-4 py-2 bg-mamacare-dark text-white rounded-lg font-medium hover:bg-mamacare-dark/90 disabled:opacity-50">
                {isBooking ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}