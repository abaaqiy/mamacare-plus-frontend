import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Building2, Calendar as CalendarIcon, Clock, User,
  Stethoscope, Loader2, ChevronLeft, ChevronRight, AlertCircle, Bell,
} from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../api/axiosClient';

const APPOINTMENT_TYPES = [
  'Antenatal',
  'Postnatal',
  'General Consultation',
  'Follow-up',
  'Emergency',
];

const DAYS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const toISO = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const buildMonthGrid = (year: number, month: number) => {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return cells;
};

export default function BookAppointment() {
  const navigate = useNavigate();

  const [patient, setPatient] = useState<any>({
    fullName: '',
    email: '',
    phone: '',
  });

  const [facilities, setFacilities] = useState<any[]>([]);
  const [selectedFacility, setSelectedFacility] = useState<any>(null);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [isLoadingFacilities, setIsLoadingFacilities] = useState(true);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(false);

  const [appointmentType, setAppointmentType] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState('');
  const [isBooking, setIsBooking] = useState(false);

  const today = new Date();
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [calYear, setCalYear] = useState(today.getFullYear());

  const grid = useMemo(() => buildMonthGrid(calYear, calMonth), [calYear, calMonth]);
  const monthName = new Date(calYear, calMonth, 1)
    .toLocaleString('default', { month: 'long' })
    .toUpperCase();
  const todayISO = toISO(today);
  const tomorrowISO = toISO(new Date(Date.now() + 86_400_000));

  // ---- Load profile + facilities ----
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axiosClient.get('/auth/me');
        const u = res.data.user;
        setPatient({
          fullName: u.fullName || '',
          email: u.email || '',
          phone: u.phone || '',
        });
      } catch {}
    };
    const fetchFacilities = async () => {
      setIsLoadingFacilities(true);
      try {
        const raw = localStorage.getItem('mamacare_user');
        const user = raw ? JSON.parse(raw) : null;
        const params = new URLSearchParams();
        if (user?.state) params.set('state', user.state);
        if (user?.city) params.set('city', user.city);
        const qs = params.toString();

        const res = await axiosClient.get(`/facilities${qs ? `?${qs}` : ''}`);
        const list = res.data.facilities || [];
        setFacilities(list);
        if (list.length === 1) setSelectedFacility(list[0]);
      } catch {
        toast.error('Could not load facilities.');
      } finally {
        setIsLoadingFacilities(false);
      }
    };
    fetchProfile();
    fetchFacilities();
  }, []);

  // ---- Load doctors for the chosen facility ----
  useEffect(() => {
    if (!selectedFacility?._id) {
      setDoctors([]);
      setSelectedDoctor(null);
      return;
    }
    const fetchDoctors = async () => {
      setIsLoadingDoctors(true);
      try {
        const res = await axiosClient.get(
          `/healthcare-workers?facility=${selectedFacility._id}`
        );
        const list = (res.data.workers || []).filter(
          (w: any) => w.isVerified && w.availabilityStatus !== 'UNAVAILABLE'
        );
        setDoctors(list);
      } catch {
        toast.error('Could not load doctors.');
      } finally {
        setIsLoadingDoctors(false);
      }
    };
    fetchDoctors();
  }, [selectedFacility?._id]);

  // ---- Compute time slots from workingHours ----
  const availableSlots = useMemo(() => {
    if (!selectedDoctor?.workingHours || !selectedDate) return [];
    const dayName = selectedDate
      .toLocaleDateString('en-US', { weekday: 'long' })
      .toLowerCase();
    const schedule = selectedDoctor.workingHours[dayName];
    if (!schedule || !schedule.isAvailable) return [];

    const toMin = (hhmm: string) => {
      const [h, m] = hhmm.split(':').map(Number);
      return h * 60 + m;
    };
    const fromMin = (mins: number) =>
      `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

    const start = toMin(schedule.start);
    const end = toMin(schedule.end);
    const slots: string[] = [];
    for (let m = start; m + 30 <= end; m += 30) slots.push(fromMin(m));
    return slots;
  }, [selectedDoctor, selectedDate]);

  // ---- Calendar handlers ----
  const handleDayClick = (day: number | null) => {
    if (!day) return;
    const candidate = new Date(calYear, calMonth, day);
    if (toISO(candidate) < tomorrowISO) {
      toast.error('Please select a future date.');
      return;
    }
    setSelectedDate(candidate);
    setSelectedTime('');
  };

  const handlePrevMonth = () => {
    if (calYear === today.getFullYear() && calMonth === today.getMonth()) return;
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };
  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  // ---- Submit ----
  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFacility) return toast.error('Please select a facility.');
    if (!appointmentType) return toast.error('Please select an appointment type.');
    if (!selectedDoctor) return toast.error('Please select a doctor.');
    if (!selectedDate) return toast.error('Please select a date.');
    if (!selectedTime) return toast.error('Please select a time slot.');

    setIsBooking(true);
    try {
      const [hours, mins] = selectedTime.split(':').map(Number);
      const scheduledAt = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
        hours,
        mins,
        0
      ).toISOString();

      const reason = notes.trim()
        ? `${appointmentType} — ${notes.trim()}`
        : appointmentType;

      const res = await axiosClient.post('/appointments', {
        facilityId: selectedFacility._id,
        scheduledAt,
        reason,
      });

      toast.success('Appointment booked!');
      navigate(`/patient/booking-confirmed/${res.data.appointment._id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to book appointment.');
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E8F0EE] -m-4 md:-m-8">
      <div className="bg-[#00765d] text-white px-4 md:px-8 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Building2 size={20} />
          <span className="font-bold text-sm tracking-wide">APPOINTMENT MANAGEMENT</span>
        </div>
        <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
          <Bell size={16} />
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-[200px_1fr_380px] gap-6">
        <aside className="bg-white rounded-2xl p-4 h-fit shadow-sm">
          <nav className="space-y-1 text-sm">
            <Link to="/patient/dashboard" className="block px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50">
              Dashboard
            </Link>
            <Link to="/patient/dashboard" className="block px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50">
              Appointments
            </Link>
            <Link to="/patient/book" className="block px-3 py-2 rounded-lg bg-[#E6F4F1] text-[#00765d] font-semibold">
              Book Appointment
            </Link>
            <Link to="/patient/messages" className="block px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50">
              Communication
            </Link>
            <Link to="/patient/records" className="block px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50">
              Attendance and Follow-up
            </Link>
          </nav>
        </aside>

        <main>
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft size={16} /> Back
          </button>

          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Book Appointment</h1>
          <p className="text-sm text-gray-500 mb-6">Schedule a new appointment for a patient</p>

          <form onSubmit={handleBook} className="bg-white rounded-2xl p-6 shadow-sm space-y-6">
            <div>
              <h2 className="font-bold text-gray-800 mb-4">Appointment Details</h2>

              {/* Patient Info */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <User size={16} className="text-[#00765d]" />
                  <span className="text-sm font-semibold text-gray-800">Patient Information</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
                    <input
                      type="text"
                      value={patient.fullName}
                      onChange={(e) => setPatient({ ...patient, fullName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
                    <input
                      type="email"
                      value={patient.email}
                      onChange={(e) => setPatient({ ...patient, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Phone number</label>
                    <input
                      type="tel"
                      value={patient.phone}
                      onChange={(e) => setPatient({ ...patient, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Appointment Details */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Stethoscope size={16} className="text-[#00765d]" />
                  <span className="text-sm font-semibold text-gray-800">Appointment Details</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Facility</label>
                    {isLoadingFacilities ? (
                      <div className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm flex items-center gap-2 text-gray-400">
                        <Loader2 className="animate-spin" size={14} /> Loading...
                      </div>
                    ) : facilities.length === 0 ? (
                      <div className="text-xs text-red-600 p-2 border border-red-200 rounded-lg">
                        No facilities available in your area.
                      </div>
                    ) : (
                      <select
                        value={selectedFacility?._id || ''}
                        onChange={(e) => {
                          const f = facilities.find((x) => x._id === e.target.value);
                          setSelectedFacility(f || null);
                          setSelectedDoctor(null);
                          setSelectedDate(null);
                          setSelectedTime('');
                        }}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
                        required
                      >
                        <option value="">Select a facility...</option>
                        {facilities.map((f: any) => (
                          <option key={f._id} value={f._id}>{f.name}</option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Appointment type</label>
                    <select
                      value={appointmentType}
                      onChange={(e) => setAppointmentType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
                      required
                    >
                      <option value="">Select type...</option>
                      {APPOINTMENT_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Select doctor</label>
                  {!selectedFacility ? (
                    <div className="text-xs text-gray-400 p-2 border border-gray-200 rounded-lg">
                      Choose a facility first.
                    </div>
                  ) : isLoadingDoctors ? (
                    <div className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm flex items-center gap-2 text-gray-400">
                      <Loader2 className="animate-spin" size={14} /> Loading doctors...
                    </div>
                  ) : doctors.length === 0 ? (
                    <div className="text-xs text-red-600 p-2 border border-red-200 rounded-lg">
                      No doctors available at this facility.
                    </div>
                  ) : (
                    <select
                      value={selectedDoctor?._id || ''}
                      onChange={(e) => {
                        const d = doctors.find((x) => x._id === e.target.value);
                        setSelectedDoctor(d || null);
                        setSelectedTime('');
                      }}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
                      required
                    >
                      <option value="">Select a doctor...</option>
                      {doctors.map((d: any) => (
                        <option key={d._id} value={d._id}>
                          Dr. {d.user?.fullName} — {d.professionalRole}
                          {d.specialty ? ` (${d.specialty})` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Additional Notes (optional)
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    rows={3}
                    placeholder="Any specific concern or context..."
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isBooking}
              className="w-full md:w-auto md:ml-auto bg-[#00765d] hover:bg-[#00654f] text-white font-semibold py-3 px-8 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isBooking ? <Loader2 className="animate-spin" size={18} /> : 'Confirm Appointment'}
            </button>
          </form>
        </main>

        <aside className="space-y-4">
          {/* Calendar */}
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <CalendarIcon size={16} className="text-[#00765d]" />
              <span className="text-sm font-semibold text-gray-800">Select Date</span>
            </div>
            <div className="text-center mb-3">
              <div className="text-lg font-bold text-gray-900">{calYear}</div>
              <div className="text-2xl font-extrabold text-gray-800 tracking-wider">
                {monthName}
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-gray-500 mb-2">
              {DAYS_SHORT.map((d, i) => <div key={i}>{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-sm">
              {grid.map((day, idx) => {
                if (!day) return <div key={idx} />;
                const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const isPast = iso < tomorrowISO;
                const isSelected =
                  selectedDate &&
                  selectedDate.getFullYear() === calYear &&
                  selectedDate.getMonth() === calMonth &&
                  selectedDate.getDate() === day;
                const isToday = iso === todayISO;

                return (
                  <button
                    type="button"
                    key={idx}
                    disabled={isPast}
                    onClick={() => handleDayClick(day)}
                    className={`py-1.5 rounded-md text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-[#00765d] text-white'
                        : isPast
                        ? 'text-gray-300 cursor-not-allowed'
                        : isToday
                        ? 'bg-[#E6F4F1] text-[#00765d]'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between mt-4">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-40"
                disabled={calYear === today.getFullYear() && calMonth === today.getMonth()}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Time slots */}
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Clock size={16} className="text-[#00765d]" />
              <span className="text-sm font-semibold text-gray-800">Available Times</span>
            </div>

            {!selectedDoctor || !selectedDate ? (
              <div className="text-xs text-gray-400 text-center py-4">
                Select a doctor and date to see available slots.
              </div>
            ) : availableSlots.length === 0 ? (
              <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 p-3 rounded-lg">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                <span>This doctor is not available on the selected date.</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {availableSlots.map((slot) => (
                  <button
                    type="button"
                    key={slot}
                    onClick={() => setSelectedTime(slot)}
                    className={`py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                      selectedTime === slot
                        ? 'bg-[#00765d] text-white border-[#00765d]'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}