import { useState, useEffect, useMemo } from 'react';
import { Search, Stethoscope, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../../api/axiosClient';

const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const fromMinutes = (mins: number): string => {
  const h = String(Math.floor(mins / 60)).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return `${h}:${m}`;
};

const localDateISO = (d: Date = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export default function FindDoctor() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [bookingForm, setBookingForm] = useState({ date: '', time: '', reason: '' });
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [isBooking, setIsBooking] = useState(false);

  const tomorrowISO = localDateISO(new Date(Date.now() + 86_400_000));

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

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter((doc) => {
      const name = (doc.user?.fullName || '').toLowerCase();
      const role = (doc.professionalRole || '').toLowerCase();
      const facility = (doc.facility?.name || '').toLowerCase();
      return name.includes(q) || role.includes(q) || facility.includes(q);
    });
  }, [doctors, searchQuery]);

  const handleDateChange = (dateStr: string) => {
    setBookingForm({ ...bookingForm, date: dateStr, time: '' });
    if (!dateStr || !selectedDoctor?.workingHours) {
      setAvailableSlots([]);
      return;
    }
    const [yy, mm, dd] = dateStr.split('-').map(Number);
    const dateObj = new Date(yy, mm - 1, dd, 12, 0, 0);
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const daySchedule = selectedDoctor.workingHours[dayName];

    if (!daySchedule || !daySchedule.isAvailable) {
      setAvailableSlots([]);
      return;
    }
    const start = toMinutes(daySchedule.start);
    const end = toMinutes(daySchedule.end);
    const slots: string[] = [];
    for (let m = start; m + 30 <= end; m += 30) {
      slots.push(fromMinutes(m));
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
        reason: bookingForm.reason,
      });
      toast.success('Appointment requested!');
      setSelectedDoctor(null);
      setBookingForm({ date: '', time: '', reason: '' });
      setAvailableSlots([]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to book appointment');
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">Find a Doctor</h1>
        <p className="text-xs md:text-sm text-gray-500 mt-1">Search for available healthcare professionals.</p>
      </div>

      <div className="relative w-full max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
        <input type="text" placeholder="Search by name or role..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-11 pr-4 py-2.5 md:py-3 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-mamacare-dark outline-none" />
      </div>

      {isLoading ? (
        <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div>
      ) : filteredDoctors.length === 0 ? (
        <div className="p-12 text-center text-gray-500 text-sm">{searchQuery ? 'No doctors match your search.' : 'No doctors available yet.'}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {filteredDoctors.map((doc) => (
            <div key={doc._id} className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 md:gap-4 mb-3 md:mb-4">
                  <div className="w-12 h-12 md:w-14 md:h-14 bg-mamacare-light/20 text-mamacare-light rounded-full flex items-center justify-center shrink-0">
                    <Stethoscope size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm md:text-base text-gray-900">Dr. {doc.user?.fullName || 'Doctor'}</h3>
                    <p className="text-xs md:text-sm text-gray-500">{doc.professionalRole}</p>
                  </div>
                </div>
                <p className="text-xs md:text-sm text-gray-600 mb-4">Works at: <span className="font-medium text-gray-800">{doc.facility?.name || 'Clinic'}</span></p>
              </div>
              <button onClick={() => { setSelectedDoctor(doc); setBookingForm({ date: '', time: '', reason: '' }); setAvailableSlots([]); }} className="w-full bg-mamacare-dark text-white py-2 md:py-2.5 rounded-lg text-sm font-medium hover:bg-mamacare-dark/90">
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
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex justify-between items-center p-4 md:p-6 border-b border-gray-100">
              <h2 className="text-base md:text-lg font-bold">Book with Dr. {selectedDoctor.user?.fullName}</h2>
              <button onClick={() => setSelectedDoctor(null)} className="text-gray-400 hover:text-red-500"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleBook} className="p-4 md:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs md:text-sm font-medium mb-1">Select Date</label>
                <input type="date" value={bookingForm.date} min={tomorrowISO} onChange={(e) => handleDateChange(e.target.value)} className="w-full px-4 py-2 border rounded-lg text-sm" required />
              </div>

              {bookingForm.date && (
                <div>
                  <label className="block text-xs md:text-sm font-medium mb-2">Available Slots</label>
                  {availableSlots.length === 0 ? (
                    <div className="p-3 bg-red-50 text-red-600 text-xs md:text-sm rounded-lg">Not available on this day.</div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {availableSlots.map((slot) => (
                        <button key={slot} type="button" onClick={() => setBookingForm({ ...bookingForm, time: slot })} className={`py-1.5 md:py-2 text-xs md:text-sm font-medium rounded-lg border ${bookingForm.time === slot ? 'bg-mamacare-dark text-white border-mamacare-dark' : 'bg-white border-gray-200'}`}>
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs md:text-sm font-medium mb-1">Reason for Visit</label>
                <textarea value={bookingForm.reason} onChange={(e) => setBookingForm({ ...bookingForm, reason: e.target.value })} className="w-full px-4 py-2 border rounded-lg text-sm" rows={2} required />
              </div>

              <div className="pt-2">
                <button type="submit" disabled={isBooking || !bookingForm.time} className="w-full bg-mamacare-dark text-white py-2.5 md:py-3 rounded-lg text-sm font-semibold disabled:opacity-50">
                  {isBooking ? 'Sending Request...' : 'Send Booking Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}