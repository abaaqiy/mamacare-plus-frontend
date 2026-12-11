import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Stethoscope, Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../api/axiosClient';

// Helper to generate time slots
const toMinutes = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const fromMinutes = (mins: number) => { const h = String(Math.floor(mins / 60)).padStart(2, '0'); const m = String(mins % 60).padStart(2, '0'); return `${h}:${m}`; };
const localDateISO = (d: Date = new Date()) => { const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const day = String(d.getDate()).padStart(2, '0'); return `${y}-${m}-${day}`; };

export default function BookAppointment() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  
  // Step 1: Facility
  const [facilities, setFacilities] = useState<any[]>([]);
  const [isLoadingFacilities, setIsLoadingFacilities] = useState(true);
  const [selectedFacility, setSelectedFacility] = useState<any>(null);

  // Step 2: Doctor
  const [doctors, setDoctors] = useState<any[]>([]);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);

  // Step 3: Booking
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [isBooking, setIsBooking] = useState(false);

  const tomorrowISO = localDateISO(new Date(Date.now() + 86_400_000));

  // 1. Fetch facilities on mount
  useEffect(() => {
    const fetchFacilities = async () => {
      try {
        // In a real app, this would pass ?state=X&city=Y from the user's profile
        const res = await axiosClient.get('/facilities');
        setFacilities(res.data.facilities || res.data || []);
      } catch (error) {
        toast.error('Failed to load facilities');
      } finally {
        setIsLoadingFacilities(false);
      }
    };
    fetchFacilities();
  }, []);

  // 2. Handle Facility Selection
  const handleSelectFacility = async (facility: any) => {
    setSelectedFacility(facility);
    setStep(2);
    setIsLoadingDoctors(true);
    try {
      const res = await axiosClient.get(`/healthcare-workers?facility=${facility._id}`);
      setDoctors(res.data.workers || []);
    } catch (error) {
      toast.error('Failed to load doctors');
    } finally {
      setIsLoadingDoctors(false);
    }
  };

  // 3. Handle Doctor Selection & Date Change
  const handleSelectDoctor = (doctor: any) => {
    setSelectedDoctor(doctor);
    setStep(3);
    setDate('');
    setTime('');
  };

  const handleDateChange = (dateStr: string) => {
    setDate(dateStr);
    setTime('');
    if (!dateStr || !selectedDoctor?.workingHours) return setAvailableSlots([]);

    const [yy, mm, dd] = dateStr.split('-').map(Number);
    const dayName = new Date(yy, mm - 1, dd).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const schedule = selectedDoctor.workingHours[dayName];

    if (!schedule || !schedule.isAvailable) return setAvailableSlots([]);

    const start = toMinutes(schedule.start);
    const end = toMinutes(schedule.end);
    const slots = [];
    for (let m = start; m + 30 <= end; m += 30) slots.push(fromMinutes(m));
    setAvailableSlots(slots);
  };

  // 4. Submit Booking
  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!time) return toast.error('Please select a time slot');
    
    setIsBooking(true);
    try {
      const scheduledAt = new Date(`${date}T${time}:00`).toISOString();
      
      await axiosClient.post('/appointments', {
        healthcareWorkerId: selectedDoctor._id,
        facilityId: selectedFacility._id,
        scheduledAt,
        reason,
      });
      
      toast.success('Appointment requested successfully!');
      navigate('/patient/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to book appointment');
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header & Progress */}
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => step > 1 ? setStep((s) => (s - 1) as any) : navigate(-1)} 
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ArrowLeft size={24} className="text-gray-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Book Appointment</h1>
          <p className="text-sm text-gray-500">Step {step} of 3</p>
        </div>
      </div>

      {/* --- STEP 1: FACILITY --- */}
      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2 mb-4"><Building2 size={20} /> Select a Facility</h2>
          {isLoadingFacilities ? <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" /></div> : (
            <div className="grid gap-4">
              {facilities.map(f => (
                <div key={f._id} onClick={() => handleSelectFacility(f)} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:border-mamacare-dark hover:shadow-md cursor-pointer transition-all flex justify-between items-center group">
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg group-hover:text-mamacare-dark">{f.name}</h3>
                    <p className="text-sm text-gray-500">{f.address?.city}, {f.address?.state}</p>
                    <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider">{f.facilityType.replace('_', ' ')}</p>
                  </div>
                  <CheckCircle2 size={24} className="text-gray-200 group-hover:text-mamacare-dark transition-colors" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- STEP 2: DOCTOR --- */}
      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2 mb-4"><Stethoscope size={20} /> Select a Doctor at {selectedFacility?.name}</h2>
          {isLoadingDoctors ? <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" /></div> : (
            <div className="grid gap-4">
              {doctors.length === 0 ? <div className="p-8 text-center text-gray-500 bg-white rounded-xl border border-gray-100">No doctors are currently registered at this facility.</div> : doctors.map(d => (
                <div key={d._id} onClick={() => handleSelectDoctor(d)} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:border-mamacare-dark hover:shadow-md cursor-pointer transition-all flex justify-between items-center group">
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg group-hover:text-mamacare-dark">Dr. {d.user?.fullName}</h3>
                    <p className="text-sm text-gray-500">{d.professionalRole}</p>
                  </div>
                  <CheckCircle2 size={24} className="text-gray-200 group-hover:text-mamacare-dark transition-colors" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- STEP 3: BOOKING --- */}
      {step === 3 && (
        <form onSubmit={handleBook} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
          <div className="bg-[#f0f7f5] p-4 rounded-xl flex items-center gap-4 text-sm">
            <div><span className="text-gray-500 block text-xs">Facility</span><strong className="text-gray-800">{selectedFacility?.name}</strong></div>
            <div className="w-px h-8 bg-gray-300"></div>
            <div><span className="text-gray-500 block text-xs">Doctor</span><strong className="text-gray-800">Dr. {selectedDoctor?.user?.fullName}</strong></div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Select Date</label>
            <input type="date" value={date} min={tomorrowISO} onChange={(e) => handleDateChange(e.target.value)} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-mamacare-dark" required />
          </div>

          {date && (
            <div>
              <label className="block text-sm font-medium mb-2">Available Slots</label>
              {availableSlots.length === 0 ? <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg">Doctor is not available on this day.</div> : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {availableSlots.map(slot => (
                    <button key={slot} type="button" onClick={() => setTime(slot)} className={`py-2 text-sm font-medium rounded-lg border ${time === slot ? 'bg-mamacare-dark text-white border-mamacare-dark' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>
                      {slot}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Reason for Visit</label>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-mamacare-dark" rows={3} placeholder="Briefly describe your symptoms or reason..." required />
          </div>

          <button type="submit" disabled={isBooking || !time} className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold disabled:opacity-50 flex justify-center items-center gap-2">
            {isBooking ? <Loader2 className="animate-spin" size={18} /> : 'Confirm Booking Request'}
          </button>
        </form>
      )}
    </div>
  );
}