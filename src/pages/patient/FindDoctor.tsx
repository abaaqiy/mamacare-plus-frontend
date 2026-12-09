import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function FindDoctor() {
  const [, setDoctors] = useState<any[]>([]);
  const [, setIsLoading] = useState(true);
  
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

  // When the patient picks a date, generate the time slots based on the doctor's schedule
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

    // Generate 30-minute slots
    const slots = [];
    let current = new Date(`${dateStr}T${daySchedule.start}:00`);
    const end = new Date(`${dateStr}T${daySchedule.end}:00`);

    while (current < end) {
      const timeString = current.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
      slots.push(timeString);
      current = new Date(current.getTime() + 30 * 60000); // Add 30 mins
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
      
      alert("Appointment request sent!");
      setSelectedDoctor(null);
      setBookingForm({ date: '', time: '', reason: '' });
      setAvailableSlots([]);
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to book");
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      {/* Doctor List ... (Keep your existing list) */}
      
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
                <input 
                  type="date" 
                  value={bookingForm.date} 
                  onChange={e => handleDateChange(e.target.value)} 
                  className="w-full px-4 py-2 border rounded-lg" 
                  required 
                />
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