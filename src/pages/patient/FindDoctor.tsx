import { useState, useEffect } from 'react';
import { Search, Stethoscope, Loader2, X } from 'lucide-react';
import { toast } from 'sonner'; // <-- IMPORT
import axiosClient from '../../api/axiosClient';

export default function FindDoctor() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [bookingForm, setBookingForm] = useState({ date: '', time: '', reason: '' });
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await axiosClient.get('/healthcare-workers');
        setDoctors(res.data.workers || []);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDoctors();
  }, []);

  const handleDateChange = (dateStr: string) => {
    setBookingForm({ ...bookingForm, date: dateStr, time: '' });
    if (!dateStr || !selectedDoctor?.workingHours) return;

    const dateObj = new Date(dateStr);
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const daySchedule = selectedDoctor.workingHours[dayName];

    if (!daySchedule || !daySchedule.isAvailable) {
      setAvailableSlots([]);
      return;
    }

    const slots = [];
    let current = new Date(`${dateStr}T${daySchedule.start}:00`);
    const end = new Date(`${dateStr}T${daySchedule.end}:00`);

    while (current < end) {
      const timeString = current.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
      slots.push(timeString);
      current = new Date(current.getTime() + 30 * 60000);
    }
    setAvailableSlots(slots);
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBooking(true);
    try {
      const scheduledAt = new Date(`${bookingForm.date}T${bookingForm.time}:00`).toISOString();
      const facilityId = selectedDoctor.facility?._id || selectedDoctor.facility;

      await axiosClient.post('/appointments', {
        healthcareWorkerId: selectedDoctor._id,
        facilityId,
        scheduledAt,
        reason: bookingForm.reason
      });
      
      toast.success("Appointment request sent! The doctor will review it."); // <-- TOAST
      setSelectedDoctor(null);
      setBookingForm({ date: '', time: '', reason: '' });
      setAvailableSlots([]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to book appointment"); // <-- TOAST
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Find a Doctor</h1>
        <p className="text-sm text-gray-500 mt-1">Search for available healthcare professionals.</p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
        <input type="text" placeholder="Search by doctor's name..." className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-mamacare-dark outline-none" />
      </div>

      {isLoading ? (
        <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {doctors.map((doc) => (
            <div key={doc._id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 bg-mamacare-light/20 text-mamacare-light rounded-full flex items-center justify-center">
                    <Stethoscope size={28} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">Dr. {doc.user?.fullName || 'Doctor'}</h3>
                    <p className="text-sm text-gray-500">{doc.professionalRole}</p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-4">Works at: <span className="font-medium text-gray-800">{doc.facility?.name || 'MamaCare Clinic'}</span></p>
              </div>
              <button onClick={() => setSelectedDoctor(doc)} className="w-full bg-mamacare-dark text-white py-2.5 rounded-lg font-medium hover:bg-mamacare-dark/90">
                Book Appointment
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Booking Modal */}
      {selectedDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedDoctor(null)}></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Book with Dr. {selectedDoctor.user?.fullName}</h2>
              <button onClick={() => setSelectedDoctor(null)} className="text-gray-400 hover:text-red-500"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleBook} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Select Date</label>
                <input type="date" value={bookingForm.date} onChange={e => handleDateChange(e.target.value)} className="w-full px-4 py-2 border rounded-lg" required />
              </div>

              {bookingForm.date && (
                <div>
                  <label className="block text-sm font-medium mb-1">Available Time Slots</label>
                  {availableSlots.length === 0 ? (
                    <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg">Doctor is not available on this day.</div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {availableSlots.map(slot => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setBookingForm({ ...bookingForm, time: slot })}
                          className={`py-2 text-sm font-medium rounded-lg border ${bookingForm.time === slot ? 'bg-mamacare-dark text-white border-mamacare-dark' : 'bg-white border-gray-200 hover:bg-gray-50'}`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">Reason for Visit</label>
                <textarea value={bookingForm.reason} onChange={e => setBookingForm({...bookingForm, reason: e.target.value})} className="w-full px-4 py-2 border rounded-lg" rows={3} required />
              </div>

              <button type="submit" disabled={isBooking || !bookingForm.time} className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold disabled:opacity-50 mt-2">
                {isBooking ? 'Sending Request...' : 'Send Booking Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}