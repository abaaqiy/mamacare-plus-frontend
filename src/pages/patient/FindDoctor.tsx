import { useState, useEffect } from 'react';
import { Search, Stethoscope, Loader2, X } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function FindDoctor() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [bookingForm, setBookingForm] = useState({ date: '', time: '', reason: '' });
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await axiosClient.get('/healthcare-workers');
        setDoctors(res.data.workers || []);
      } catch (error) {
        console.error("Failed to fetch doctors", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDoctors();
  }, []);

   const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBooking(true);
    try {
      const scheduledAt = new Date(`${bookingForm.date}T${bookingForm.time}`).toISOString();
      
      // Safely extract IDs
      const facilityId = selectedDoctor.facility?._id || selectedDoctor.facility;
      
      const payload = {
        healthcareWorkerId: selectedDoctor._id,
        facilityId: facilityId,
        scheduledAt,
        reason: bookingForm.reason
      };

      console.log("SENDING BOOKING PAYLOAD:", payload);

      if (!payload.facilityId) {
        alert("Error: This doctor does not have a valid facility linked.");
        setIsBooking(false);
        return;
      }

      await axiosClient.post('/appointments', payload);
      
      alert("Appointment request sent! The doctor will review it.");
      setSelectedDoctor(null);
      setBookingForm({ date: '', time: '', reason: '' });
    } catch (error: any) {
      console.error("BOOKING ERROR:", error.response?.data);
      alert(error.response?.data?.message || "Failed to book appointment");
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
              <button onClick={() => setSelectedDoctor(doc)} className="w-full bg-mamacare-dark text-white py-2.5 rounded-lg font-medium hover:bg-mamacare-dark/90 transition-colors">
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
                <label className="block text-sm font-medium mb-1">Preferred Date</label>
                <input type="date" value={bookingForm.date} onChange={e => setBookingForm({...bookingForm, date: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Preferred Time</label>
                <input type="time" value={bookingForm.time} onChange={e => setBookingForm({...bookingForm, time: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Reason for Visit</label>
                <textarea value={bookingForm.reason} onChange={e => setBookingForm({...bookingForm, reason: e.target.value})} className="w-full px-4 py-2 border rounded-lg" rows={3} placeholder="Routine checkup..." required />
              </div>
              <button type="submit" disabled={isBooking} className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold mt-2">
                {isBooking ? 'Sending Request...' : 'Send Booking Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}