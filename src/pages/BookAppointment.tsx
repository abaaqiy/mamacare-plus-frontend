import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Calendar as CalendarIcon, Clock, User, Stethoscope,
  Loader2, ChevronLeft, ChevronRight, AlertCircle, Link2,
} from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../api/axiosClient';

const APPOINTMENT_TYPES = [
  'Antenatal', 'Postnatal', 'General Consultation', 'Follow-up', 'Emergency',
];

const APPOINTMENT_SPECIALTY_MAP: Record<string, string[]> = {
  'Antenatal': ['obstetrics', 'gynaecology', 'gynecology', 'obstetrics & gynaecology', 'obstetrics and gynaecology', 'midwifery'],
  'Postnatal': ['obstetrics', 'gynaecology', 'gynecology', 'obstetrics & gynaecology', 'obstetrics and gynaecology', 'midwifery'],
  'General Consultation': ['general', 'family medicine', 'internal medicine', 'general practitioner'],
  'Follow-up': [],
  'Emergency': ['obstetrics', 'gynaecology', 'gynecology', 'emergency', 'general'],
};

const DAYS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const SLOT_DURATION_MIN = 30;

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

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};

const fromMin = (mins: number) =>
  `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

// Generate all 30-min slots across every day of the week from a doctor's workingHours
const getDoctorSlotPool = (doctor: any): string[] => {
  if (!doctor?.workingHours) return [];
  const pool = new Set<string>();
  Object.values(doctor.workingHours).forEach((day: any) => {
    if (!day?.isAvailable || !day.start || !day.end) return;
    const start = toMin(day.start);
    const end = toMin(day.end);
    for (let m = start; m + SLOT_DURATION_MIN <= end; m += SLOT_DURATION_MIN) {
      pool.add(fromMin(m));
    }
  });
  return Array.from(pool).sort();
};

export default function BookAppointment() {
  const navigate = useNavigate();
  const [patient, setPatient] = useState<any>({ fullName: '', email: '', phone: '' });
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

  // Follow-up state
  const [patientAppointments, setPatientAppointments] = useState<any[]>([]);
  const [isLoadingAppointments, setIsLoadingAppointments] = useState(false);
  const [selectedPriorAppointment, setSelectedPriorAppointment] = useState<any>(null);

  const today = new Date();
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [calYear, setCalYear] = useState(today.getFullYear());

  const grid = useMemo(() => buildMonthGrid(calYear, calMonth), [calYear, calMonth]);
  const monthName = new Date(calYear, calMonth, 1).toLocaleString('default', { month: 'long' }).toUpperCase();
  const todayISO = toISO(today);
  const tomorrowISO = toISO(new Date(Date.now() + 86_400_000));

  const isFollowUp = appointmentType === 'Follow-up';

  // ---- Load profile + facilities ----
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axiosClient.get('/auth/me');
        const u = res.data.user;
        setPatient({ fullName: u.fullName || '', email: u.email || '', phone: u.phone || '' });
      } catch {}
    };
    const fetchFacilities = async () => {
      setIsLoadingFacilities(true);
      try {
        const raw = localStorage.getItem('mamacare_user');
        const user = raw ? JSON.parse(raw) : null;
        const params = new URLSearchParams();
        if (user?.state) params.set('state', user.state);
        const locationFilter = user?.lga || user?.city;
        if (locationFilter) params.set('city', locationFilter);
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

  // ---- Load prior appointments if Follow-up ----
  useEffect(() => {
    if (!isFollowUp) { setSelectedPriorAppointment(null); return; }
    const fetchAppointments = async () => {
      setIsLoadingAppointments(true);
      try {
        const res = await axiosClient.get('/appointments/my-appointments');
        const all = res.data.appointments || [];
        const eligible = all
          .filter((a: any) => ['ATTENDED', 'MISSED'].includes(a.status))
          .sort((a: any, b: any) =>
            new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()
          );
        setPatientAppointments(eligible);
      } catch {
        toast.error('Could not load your previous appointments.');
        setPatientAppointments([]);
      } finally {
        setIsLoadingAppointments(false);
      }
    };
    fetchAppointments();
  }, [isFollowUp]);

  // ---- When a prior appointment is picked in Follow-up: lock facility ----
  useEffect(() => {
    if (!selectedPriorAppointment) return;
    const priorFacilityId =
      selectedPriorAppointment.facility?._id || selectedPriorAppointment.facility;
    const matchedFacility = facilities.find((f: any) => String(f._id) === String(priorFacilityId));
    if (matchedFacility) setSelectedFacility(matchedFacility);
  }, [selectedPriorAppointment, facilities]);

  // ---- Fetch doctors for facility (now triggered only after date + time chosen) ----
  const canFetchDoctors = !!selectedFacility?._id && !!selectedDate && !!selectedTime;

  useEffect(() => {
    if (!canFetchDoctors) {
      setDoctors([]);
      setSelectedDoctor(null);
      return;
    }
    const fetchDoctors = async () => {
      setIsLoadingDoctors(true);
      try {
        const res = await axiosClient.get(`/healthcare-workers?facility=${selectedFacility._id}`);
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
  }, [canFetchDoctors, selectedFacility?._id]);

  // ---- Filter: available on that weekday + at that time + specialty match ----
  const selectedDayName = selectedDate
    ? selectedDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase()
    : null;

  const matchingDoctors = useMemo(() => {
    if (!selectedDate || !selectedTime) return [];
    let pool = doctors;

    // 1. Specialty filter
    if (appointmentType) {
      const accepted = APPOINTMENT_SPECIALTY_MAP[appointmentType];
      if (accepted && accepted.length > 0) {
        pool = pool.filter((d: any) => {
          const spec = (d.specialty || '').toLowerCase();
          const role = (d.professionalRole || '').toLowerCase();
          return accepted.some((n) => spec.includes(n) || role.includes(n));
        });
      }
    }

    // 2. Follow-up: prefer prior doctor
    if (isFollowUp && selectedPriorAppointment) {
      const priorWorkerId =
        selectedPriorAppointment.healthcareWorker?._id ||
        selectedPriorAppointment.healthcareWorker;
      if (priorWorkerId) {
        const same = pool.filter((d: any) => String(d._id) === String(priorWorkerId));
        if (same.length > 0) pool = same;
      }
    }

    // 3. Availability on selected weekday + selected time inside working hours
    const selectedMin = toMin(selectedTime);
    return pool.filter((d: any) => {
      const schedule = d.workingHours?.[selectedDayName || ''];
      if (!schedule || !schedule.isAvailable) return false;
      const start = toMin(schedule.start);
      const end = toMin(schedule.end);
      return selectedMin >= start && selectedMin + SLOT_DURATION_MIN <= end;
    });
  }, [doctors, selectedDate, selectedTime, selectedDayName, appointmentType, isFollowUp, selectedPriorAppointment]);

  // Clear doctor if it drops out of the matching set
  useEffect(() => {
    if (selectedDoctor && !matchingDoctors.some((d: any) => d._id === selectedDoctor._id)) {
      setSelectedDoctor(null);
    }
  }, [matchingDoctors, selectedDoctor]);

  // ---- Time-slot options: union of all doctors' slot pools (only active when date chosen) ----
  const allPossibleSlots = useMemo(() => {
    if (doctors.length === 0) return [];
    const pool = new Set<string>();
    doctors.forEach((d: any) => {
      // If specialty filter applies, only include matching doctors
      if (appointmentType) {
        const accepted = APPOINTMENT_SPECIALTY_MAP[appointmentType];
        if (accepted && accepted.length > 0) {
          const spec = (d.specialty || '').toLowerCase();
          const role = (d.professionalRole || '').toLowerCase();
          const ok = accepted.some((n) => spec.includes(n) || role.includes(n));
          if (!ok) return;
        }
      }
      getDoctorSlotPool(d).forEach((s) => pool.add(s));
    });
    return Array.from(pool).sort();
  }, [doctors, appointmentType]);

  // When user changes date: clear time (slot pool may be smaller on that specific day)
  const handleDayClick = (day: number | null) => {
    if (!day) return;
    const candidate = new Date(calYear, calMonth, day);
    if (toISO(candidate) < tomorrowISO) {
      toast.error('Please select a future date.');
      return;
    }
    setSelectedDate(candidate);
    setSelectedTime('');
    setSelectedDoctor(null);
  };

  const handlePrevMonth = () => {
    if (calYear === today.getFullYear() && calMonth === today.getMonth()) return;
    if (calMonth === 0) { setCalMonth(11); setCalYear((y) => y - 1); }
    else setCalMonth((m) => m - 1);
  };
  const handleNextMonth = () => {
    if (calMonth === 11) { setCalMonth(0); setCalYear((y) => y + 1); }
    else setCalMonth((m) => m + 1);
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFacility) return toast.error('Please select a facility.');
    if (!appointmentType) return toast.error('Please select an appointment type.');
    if (isFollowUp && !selectedPriorAppointment) {
      return toast.error('Please select the previous appointment this follow-up is for.');
    }
    if (!selectedDate) return toast.error('Please select a date.');
    if (!selectedTime) return toast.error('Please select a time slot.');
    if (!selectedDoctor) return toast.error('Please select an available doctor.');

    setIsBooking(true);
    try {
      const [hours, mins] = selectedTime.split(':').map(Number);
      const scheduledAt = new Date(
        selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(),
        hours, mins, 0
      ).toISOString();

      let reason = appointmentType;
      if (isFollowUp && selectedPriorAppointment) {
        const ref = `MC-${String(selectedPriorAppointment._id).slice(0, 4).toUpperCase()}`;
        const priorDate = new Date(selectedPriorAppointment.scheduledAt).toLocaleDateString('en-GB', {
          day: 'numeric', month: 'short', year: 'numeric',
        });
        const priorReason = (selectedPriorAppointment.reason || 'Consultation').split('—')[0].trim();
        const notesSuffix = notes.trim() ? ` — ${notes.trim()}` : '';
        reason = `Follow-up (${ref} · ${priorReason} · ${priorDate})${notesSuffix}`;
      } else if (notes.trim()) {
        reason = `${appointmentType} — ${notes.trim()}`;
      }

      const res = await axiosClient.post('/appointments', {
        facilityId: selectedFacility._id,
        healthcareWorkerId: selectedDoctor._id,
        scheduledAt,
        reason,
      });
      toast.success('Appointment booked!');
      navigate(`/patient/booking-confirmed/${res.data.appointment._id}`);
    } catch (err: any) {
      const status = err.response?.status;
      const backendMsg = err.response?.data?.message;
      if (status === 401) { toast.error('Your session expired. Please log in again.'); navigate('/login'); return; }
      if (status === 403) { toast.error(backendMsg || 'You are not authorised to book appointments.'); return; }
      if (status === 404) { toast.error(backendMsg || 'Facility or doctor no longer available.'); return; }
      if (status === 400 || status === 409) { toast.error(backendMsg || 'Please check your booking details.'); return; }
      toast.error(backendMsg || 'Could not book appointment. Please try again.');
    } finally {
      setIsBooking(false);
    }
  };

  const fieldClass =
    'w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d]';
  const labelClass = 'block text-sm font-semibold text-gray-700 mb-1.5';

  const formatApptOption = (a: any) => {
    const ref = `MC-${String(a._id).slice(0, 4).toUpperCase()}`;
    const dt = new Date(a.scheduledAt).toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
    const doctor = a.healthcareWorker?.user?.fullName
      ? `Dr. ${a.healthcareWorker.user.fullName}`
      : 'No doctor';
    const reasonBase = (a.reason || 'Consultation').split('—')[0].trim();
    const statusLabel = a.status === 'ATTENDED' ? 'Attended' : 'Missed';
    return `${ref} · ${reasonBase} · ${dt} · ${doctor} · ${statusLabel}`;
  };

  // Friendly helper for "why can't I pick a doctor yet?"
  const doctorStageHint = !selectedDate
    ? 'Pick a date first to see available time slots.'
    : !selectedTime
    ? 'Pick a time slot, then available doctors for that time will appear.'
    : isLoadingDoctors
    ? 'Loading doctors...'
    : null;

  return (
    <div className="max-w-[1100px] mx-auto space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">Book appointment</h1>
        <p className="text-sm text-gray-500 mt-1">
          Choose your facility, appointment type, date and time — then pick from doctors available at that moment.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
        <main>
          <form onSubmit={handleBook} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-6">
            <div>
              <h2 className="font-bold text-gray-900 mb-4">Appointment details</h2>

              {/* Patient info */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <User size={16} className="text-[#00765d]" />
                  <span className="text-sm font-semibold text-gray-800">Patient information</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Name</label>
                    <input
                      type="text"
                      value={patient.fullName}
                      onChange={(e) => setPatient({ ...patient, fullName: e.target.value })}
                      className={fieldClass}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Email</label>
                    <input
                      type="email"
                      value={patient.email}
                      onChange={(e) => setPatient({ ...patient, email: e.target.value })}
                      className={fieldClass}
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Phone number</label>
                    <input
                      type="tel"
                      value={patient.phone}
                      onChange={(e) => setPatient({ ...patient, phone: e.target.value })}
                      className={fieldClass}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Appointment details */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Stethoscope size={16} className="text-[#00765d]" />
                  <span className="text-sm font-semibold text-gray-800">Appointment details</span>
                </div>

                {/* Step 1 — Appointment type */}
                <div className="mb-4">
                  <label className={labelClass}>
                    <span className="text-[#00765d] mr-1">1.</span>Appointment type
                  </label>
                  <select
                    value={appointmentType}
                    onChange={(e) => {
                      setAppointmentType(e.target.value);
                      setSelectedPriorAppointment(null);
                      setSelectedDoctor(null);
                    }}
                    className={fieldClass}
                    required
                  >
                    <option value="">Select type...</option>
                    {APPOINTMENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* Follow-up: choose prior appointment */}
                {isFollowUp && (
                  <div className="mb-4 p-4 rounded-xl bg-[#E6F4F1] border border-[#00765d]/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Link2 size={14} className="text-[#00765d]" />
                      <label className="text-sm font-semibold text-gray-800">
                        Which appointment is this follow-up for?
                      </label>
                    </div>
                    {isLoadingAppointments ? (
                      <div className={`${fieldClass} flex items-center gap-2 text-gray-400`}>
                        <Loader2 className="animate-spin" size={14} /> Loading your appointments...
                      </div>
                    ) : patientAppointments.length === 0 ? (
                      <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 p-3 rounded-lg">
                        You don't have any attended or missed appointments yet, so a follow-up can't be linked.
                      </div>
                    ) : (
                      <select
                        value={selectedPriorAppointment?._id || ''}
                        onChange={(e) => {
                          const found = patientAppointments.find((a) => a._id === e.target.value);
                          setSelectedPriorAppointment(found || null);
                          setSelectedDoctor(null);
                        }}
                        className={fieldClass}
                        required
                      >
                        <option value="">Select previous appointment...</option>
                        {patientAppointments.map((a) => (
                          <option key={a._id} value={a._id}>
                            {formatApptOption(a)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {/* Step 2 — Facility */}
                <div className="mb-4">
                  <label className={labelClass}>
                    <span className="text-[#00765d] mr-1">2.</span>Facility
                  </label>
                  {isLoadingFacilities ? (
                    <div className={`${fieldClass} flex items-center gap-2 text-gray-400`}>
                      <Loader2 className="animate-spin" size={14} /> Loading...
                    </div>
                  ) : facilities.length === 0 ? (
                    <div className="text-xs text-red-600 p-3 border border-red-200 rounded-lg bg-red-50">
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
                      className={fieldClass}
                      disabled={isFollowUp && !!selectedPriorAppointment}
                      required
                    >
                      <option value="">Select a facility...</option>
                      {facilities.map((f: any) => (
                        <option key={f._id} value={f._id}>{f.name}</option>
                      ))}
                    </select>
                  )}
                  {isFollowUp && selectedPriorAppointment && (
                    <p className="text-xs text-gray-400 mt-1">
                      Locked to the facility from your previous appointment.
                    </p>
                  )}
                </div>

                {/* Step 3 hint — tells user to pick date/time from the right-hand panel next */}
                <div className="mb-4 p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="flex items-start gap-2 text-sm text-gray-700">
                    <CalendarIcon size={16} className="text-[#00765d] mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold">
                        <span className="text-[#00765d] mr-1">3.</span>Pick a date &amp; time
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Use the <strong>Select date</strong> and <strong>Available times</strong> panels on the right.
                        {selectedDate && (
                          <>
                            {' '}Currently selected:{' '}
                            <strong>
                              {selectedDate.toLocaleDateString('en-GB', {
                                weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
                              })}
                            </strong>
                            {selectedTime && <> at <strong>{selectedTime}</strong></>}.
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Step 4 — Doctor (only after date + time) */}
                <div className="mb-4">
                  <label className={labelClass}>
                    <span className="text-[#00765d] mr-1">4.</span>Select doctor
                  </label>

                  {doctorStageHint ? (
                    <div className="text-xs text-gray-500 p-3 border border-gray-200 rounded-lg bg-gray-50 flex items-center gap-2">
                      {isLoadingDoctors && <Loader2 className="animate-spin" size={14} />}
                      {doctorStageHint}
                    </div>
                  ) : doctors.length === 0 ? (
                    <div className="text-xs text-red-600 p-3 border border-red-200 rounded-lg bg-red-50">
                      No doctors available at this facility.
                    </div>
                  ) : matchingDoctors.length === 0 ? (
                    <div className="text-xs text-amber-700 p-3 border border-amber-200 rounded-lg bg-amber-50">
                      No doctor matches <strong>{appointmentType || 'this slot'}</strong> at{' '}
                      <strong>{selectedTime}</strong> on{' '}
                      <strong>
                        {selectedDate?.toLocaleDateString('en-GB', {
                          weekday: 'long', day: 'numeric', month: 'short',
                        })}
                      </strong>
                      . Try a different time or date.
                    </div>
                  ) : (
                    <select
                      value={selectedDoctor?._id || ''}
                      onChange={(e) => {
                        const d = matchingDoctors.find((x) => x._id === e.target.value);
                        setSelectedDoctor(d || null);
                      }}
                      className={fieldClass}
                      required
                    >
                      <option value="">Select a doctor...</option>
                      {matchingDoctors.map((d: any) => (
                        <option key={d._id} value={d._id}>
                          Dr. {d.user?.fullName} — {d.professionalRole}
                          {d.specialty ? ` (${d.specialty})` : ''}
                        </option>
                      ))}
                    </select>
                  )}

                  {selectedDate && selectedTime && doctors.length > 0 && (
                    <p className="text-xs text-gray-400 mt-1">
                      {matchingDoctors.length} of {doctors.length} doctors available at{' '}
                      {selectedTime} on {selectedDate.toLocaleDateString('en-GB', { weekday: 'short' })}.
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Additional notes (optional)</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className={fieldClass}
                    rows={3}
                    placeholder="Any specific concern or context..."
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-gray-100">
              <button
                type="submit"
                disabled={isBooking}
                className="w-full md:w-auto bg-[#00765d] hover:bg-[#00654f] text-white font-semibold py-3 px-8 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                {isBooking ? <Loader2 className="animate-spin" size={18} /> : 'Confirm appointment'}
              </button>
            </div>
          </form>
        </main>

        <aside className="space-y-4">
          {/* Calendar */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <CalendarIcon size={16} className="text-[#00765d]" />
              <span className="text-sm font-semibold text-gray-800">Select date</span>
            </div>
            <div className="text-center mb-3">
              <div className="text-lg font-bold text-gray-900">{calYear}</div>
              <div className="text-2xl font-extrabold text-gray-800 tracking-wider">{monthName}</div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-gray-500 mb-2">
              {DAYS_SHORT.map((d, i) => <div key={i}>{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-sm">
              {grid.map((day, idx) => {
                if (!day) return <div key={idx} />;
                const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const isPast = iso < tomorrowISO;
                const isSelected = selectedDate &&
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
                      isSelected ? 'bg-[#00765d] text-white'
                        : isPast ? 'text-gray-300 cursor-not-allowed'
                        : isToday ? 'bg-[#E6F4F1] text-[#00765d]'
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

          {/* Time slots — now shown before doctor selection */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Clock size={16} className="text-[#00765d]" />
              <span className="text-sm font-semibold text-gray-800">Available times</span>
            </div>
            {!selectedDate ? (
              <div className="text-xs text-gray-400 text-center py-4">
                Pick a date to see available times.
              </div>
            ) : allPossibleSlots.length === 0 ? (
              <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 p-3 rounded-lg">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                <span>No time slots available for this appointment type.</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {allPossibleSlots.map((slot) => (
                  <button
                    type="button"
                    key={slot}
                    onClick={() => {
                      setSelectedTime(slot);
                      setSelectedDoctor(null);
                    }}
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

            {selectedTime && (
              <p className="text-xs text-gray-500 mt-3">
                Time selected. Available doctors are now shown on the left.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}