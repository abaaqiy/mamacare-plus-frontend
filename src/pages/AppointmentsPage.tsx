import { useState, useEffect } from 'react';
import { Calendar, Clock, User, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { getWorkerAppointments, updateAppointmentStatus, getMyMothers } from '../api/appointments';
import axiosClient from '../api/axiosClient';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [mothers, setMothers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);

  const [formData, setFormData] = useState({
    motherId: '',
    date: '',
    notes: ''
  });
  const [selectedTime, setSelectedTime] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const aptData = await getWorkerAppointments();
      const motherData = await getMyMothers();
      setAppointments(aptData.appointments || []);
      setMothers(motherData.mothers || []);
    } catch (error) {
      console.error("Failed to fetch data", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    
    if (!formData.motherId || !formData.date || !selectedTime || !formData.notes) {
      setFormError('Please fill in all required fields.');
      return;
    }

    setIsBooking(true);
    try {
      const scheduledAt = new Date(`${formData.date}T${selectedTime}`).toISOString();
      
      await axiosClient.post('/appointments/worker-schedule', {
        motherId: formData.motherId,
        scheduledAt: scheduledAt,
        reason: formData.notes
      });
      
      setFormData({ motherId: '', date: '', notes: '' });
      setSelectedTime('');
      fetchData();
      alert('Appointment booked successfully!');
    } catch (error: any) {
      setFormError(error.response?.data?.message || 'Failed to book appointment.');
    } finally {
      setIsBooking(false);
    }
  };

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await updateAppointmentStatus(id, newStatus);
      setAppointments(prev => 
        prev.map(apt => apt._id === id ? { ...apt, status: newStatus } : apt)
      );
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to update status.");
    }
  };

  const timeSlots = ['08:00', '08:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30'];

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Appointment Management</h1>
        <p className="text-sm text-gray-500 mt-1">Schedule and manage patient appointments</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: Booking Form */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 lg:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-800">Book Appointment</h2>
            <p className="text-sm text-gray-500">Schedule a new appointment for a patient</p>
          </div>

          {formError && <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100">{formError}</div>}

          <form onSubmit={handleBookAppointment} className="space-y-8">
            {/* Patient Information */}
            <div>
              <div className="flex items-center gap-2 mb-4 text-mamacare-dark border-b border-gray-100 pb-2">
                <User size={18} /> <h3 className="font-semibold text-sm">Patient Information</h3>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Select Patient</label>
                <select 
                  value={formData.motherId} 
                  onChange={e => setFormData({...formData, motherId: e.target.value})}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-mamacare-dark outline-none bg-white"
                >
                  <option value="">Select patient...</option>
                  {mothers.map(m => <option key={m._id} value={m._id}>{m.fullName}</option>)}
                </select>
              </div>
            </div>

            {/* Appointment Details */}
            <div>
              <div className="flex items-center gap-2 mb-4 text-mamacare-dark border-b border-gray-100 pb-2">
                <Calendar size={18} /> <h3 className="font-semibold text-sm">Appointment Details</h3>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Reason for Visit *</label>
                <textarea 
                  value={formData.notes} 
                  onChange={e => setFormData({...formData, notes: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-mamacare-dark outline-none" 
                  rows={2} 
                  placeholder="e.g. Routine checkup..."
                ></textarea>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isBooking} 
              className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold hover:bg-mamacare-dark/90 disabled:opacity-50 shadow-md"
            >
              {isBooking ? 'Booking...' : 'Confirm Appointment'}
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: Date & Time */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#F4F7F6] rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-mamacare-dark font-semibold mb-4">
              <Calendar size={18} /> Select Date *
            </div>
            <input 
              type="date" 
              value={formData.date} 
              onChange={e => setFormData({...formData, date: e.target.value})} 
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-mamacare-dark outline-none bg-white" 
            />
          </div>

          <div className="bg-[#F4F7F6] rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-mamacare-dark font-semibold mb-4">
              <Clock size={18} /> Available Times *
            </div>
            <div className="grid grid-cols-2 gap-3">
              {timeSlots.map((time) => (
                <button
                  key={time}
                  type="button"
                  onClick={() => setSelectedTime(time)}
                  className={`py-2.5 rounded-lg text-sm font-medium transition-colors border shadow-sm ${
                    selectedTime === time 
                      ? 'bg-[#00765d] text-white border-[#00765d]' 
                      : 'bg-white text-gray-700 border-gray-200 hover:border-mamacare-dark'
                  }`}
                >
                  {time}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Appointments Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mt-8">
        <div className="p-5 border-b border-gray-100 bg-[#F4F7F6]">
          <h3 className="font-bold text-gray-800 text-lg">Recent Appointments</h3>
        </div>
        {isLoading ? (
          <div className="p-12 flex justify-center text-mamacare-dark"><Loader2 className="animate-spin" size={32} /></div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 font-medium">Patient</th>
                <th className="px-6 py-4 font-medium">Date & Time</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {appointments.map((apt) => (
                <tr key={apt._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-800">{apt.mother?.fullName}</td>
                  <td className="px-6 py-4 text-gray-500">
                    {new Date(apt.scheduledAt).toLocaleDateString()} at {new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      apt.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                    }`}>{apt.status}</span>
                  </td>
                  <td className="px-6 py-4">
                    {apt.status === 'REQUESTED' && apt.initiatedBy === 'MOTHER' ? (
                      <div className="flex gap-2">
                        <button onClick={() => handleStatusUpdate(apt._id, 'CONFIRMED')} className="text-green-600 hover:bg-green-50 p-1.5 rounded"><CheckCircle size={18} /></button>
                        <button onClick={() => handleStatusUpdate(apt._id, 'REJECTED')} className="text-red-600 hover:bg-red-50 p-1.5 rounded"><XCircle size={18} /></button>
                      </div>
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!isLoading && appointments.length === 0 && (
          <div className="p-8 text-center text-gray-400 text-sm">No appointments found.</div>
        )}
      </div>
    </div>
  );
}