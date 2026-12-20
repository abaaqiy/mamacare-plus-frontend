import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  ChevronRight,
  Loader2,
  Building2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { NIGERIAN_STATES, getLgasForState } from '../data/nigerianLgas';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

axiosClient.interceptors.request.use((config) => {
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('mamacare_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const APPOINTMENT_TYPES = [
  'Antenatal',
  'Postnatal',
  'General Consultation',
  'Emergency',
  'Follow-up',
];

const APPOINTMENT_SPECIALTY_MAP: Record<string, string[]> = {
  Antenatal: ['obstetrics', 'gynaecology', 'midwifery'],
  Postnatal: ['obstetrics', 'gynaecology', 'midwifery'],
  'General Consultation': ['general', 'family', 'internal medicine'],
  Emergency: ['obstetrics', 'gynaecology', 'emergency', 'general'],
  'Follow-up': [],
};

type Facility = {
  _id: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
};

type Doctor = {
  _id: string;
  user?: { fullName?: string; email?: string; phone?: string };
  fullName?: string;
  specialty?: string;
  availability?: Array<{
    dayOfWeek?: string;
    weekday?: string;
    startTime?: string;
    endTime?: string;
    start?: string;
    end?: string;
  }>;
  workingHours?: Array<{
    dayOfWeek?: string;
    weekday?: string;
    startTime?: string;
    endTime?: string;
    start?: string;
    end?: string;
  }>;
};

type PriorAppointment = {
  _id: string;
  reference?: string;
  appointmentType?: string;
  reason?: string;
  scheduledAt?: string;
  appointmentDate?: string;
  date?: string;
  status: string;
  doctor?: { fullName?: string; user?: { fullName?: string } };
  facility?: { _id?: string; name?: string } | string;
};

function getDayName(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { weekday: 'long' }); // e.g. "Monday"
}

function timeToMinutes(t: string): number {
  if (!t) return 0;
  const [h, m] = t.split(':').map((n) => parseInt(n, 10));
  if (isNaN(h)) return 0;
  return h * 60 + (isNaN(m) ? 0 : m);
}

function generateSlots(start: string, end: string): string[] {
  const slots: string[] = [];
  const startMin = timeToMinutes(start);
  const endMin = timeToMinutes(end);
  for (let m = startMin; m < endMin; m += 30) {
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}

function doctorWorksAt(doctor: Doctor, dateStr: string, timeStr: string): boolean {
  if (!dateStr || !timeStr) return false;
  const day = getDayName(dateStr).toLowerCase();
  const schedule = doctor.availability || doctor.workingHours || [];
  if (!Array.isArray(schedule) || schedule.length === 0) return false;

  const selectedMin = timeToMinutes(timeStr);

  return schedule.some((slot) => {
    const slotDay = String(slot.dayOfWeek || slot.weekday || '').toLowerCase();
    if (slotDay !== day) return false;
    const s = timeToMinutes(slot.startTime || slot.start || '08:00');
    const e = timeToMinutes(slot.endTime || slot.end || '17:00');
    return selectedMin >= s && selectedMin < e;
  });
}

export default function BookAppointment() {
  const navigate = useNavigate();

  const cachedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_user') || '{}');
    } catch {
      return {};
    }
  }, []);

  // Extract assigned facility from signup/login user details
  const assignedFacilityFromUser: Facility | null = useMemo(() => {
    const f = cachedUser?.facility;
    if (f && typeof f === 'object' && f._id) {
      return { _id: f._id, name: f.name || 'Assigned Facility', address: f.address };
    }
    if (cachedUser?.facilityId) {
      return { _id: String(cachedUser.facilityId), name: cachedUser.facilityName || 'Assigned Facility' };
    }
    return null;
  }, [cachedUser]);

  const [appointmentType, setAppointmentType] = useState('');
  const [facilityId, setFacilityId] = useState(assignedFacilityFromUser?._id || '');
  const [facilityLocked, setFacilityLocked] = useState(Boolean(assignedFacilityFromUser?._id));
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(assignedFacilityFromUser);

  const [state, setState] = useState(cachedUser?.state || '');
  const [lga, setLga] = useState(cachedUser?.city || cachedUser?.lga || '');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loadingFacilities, setLoadingFacilities] = useState(false);

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [doctorId, setDoctorId] = useState('');

  const [priorAppointments, setPriorAppointments] = useState<PriorAppointment[]>([]);
  const [selectedPriorId, setSelectedPriorId] = useState('');
  const [loadingPriors, setLoadingPriors] = useState(false);

  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const lgas = getLgasForState(state);

  // 1. Hydrate fresh facility/user from /auth/me and/or /facilities
  useEffect(() => {
    let cancelled = false;
    axiosClient
      .get('/auth/me')
      .then((res) => {
        if (cancelled) return;
        const u = res.data?.user;
        if (!u) return;
        localStorage.setItem('mamacare_user', JSON.stringify(u));

        if (u.state) setState((prev: any) => prev || u.state);
        if (u.city || u.lga) setLga((prev: any) => prev || u.city || u.lga);

        const f = u.facility;
        if (f && typeof f === 'object' && f._id) {
          const fac: Facility = {
            _id: f._id,
            name: f.name || 'Assigned Facility',
            address: f.address,
          };
          setFacilityId(fac._id);
          setSelectedFacility(fac);
          setFacilityLocked(true);
        } else if (u.facility && typeof u.facility === 'string') {
          // Only string ID present — fetch facility name from list
          setFacilityId(u.facility);
          setFacilityLocked(true);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // 2. If facilityId is locked but facility name is missing, resolve it via /facilities
  useEffect(() => {
    if (!facilityId || selectedFacility?.name) return;
    axiosClient
      .get('/facilities')
      .then((res) => {
        const list: Facility[] = res.data?.facilities || res.data?.data || [];
        const match = list.find((f) => f._id === facilityId);
        if (match) {
          setSelectedFacility(match);
          if (match.city) setLga((prev: any) => prev || match.city || '');
          if (match.state) setState((prev: any) => prev || match.state || '');
        }
      })
      .catch(() => {});
  }, [facilityId, selectedFacility]);

  // 3. If facility is NOT locked (user has no assigned facility), allow choosing by State/LGA
  useEffect(() => {
    if (facilityLocked || !lga) return;
    let cancelled = false;
    setLoadingFacilities(true);
    axiosClient
      .get('/facilities', { params: { city: lga, state } })
      .then((res) => {
        if (cancelled) return;
        const list = res.data?.facilities || res.data?.data || [];
        setFacilities(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) setFacilities([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingFacilities(false);
      });
    return () => {
      cancelled = true;
    };
  }, [facilityLocked, lga, state]);

  // 4. Fetch prior appointments when Follow-up selected
  useEffect(() => {
    if (appointmentType !== 'Follow-up') return;
    setLoadingPriors(true);
    axiosClient
      .get('/appointments/my-appointments')
      .then((res) => {
        const list: PriorAppointment[] = res.data?.appointments || res.data?.data || [];
        const eligible = (Array.isArray(list) ? list : []).filter(
          (a) => a.status === 'ATTENDED' || a.status === 'MISSED'
        );
        setPriorAppointments(eligible);
      })
      .catch(() => setPriorAppointments([]))
      .finally(() => setLoadingPriors(false));
  }, [appointmentType]);

  // When prior appointment is picked, lock its facility and preselect doctor if present
  const handleSelectPrior = (priorId: string) => {
    setSelectedPriorId(priorId);
    const prior = priorAppointments.find((p) => p._id === priorId);
    if (!prior) return;
    const facId = typeof prior.facility === 'object' ? prior.facility?._id : prior.facility;
    if (facId) {
      setFacilityId(facId);
      setFacilityLocked(true);
      if (typeof prior.facility === 'object' && prior.facility) {
        setSelectedFacility({ _id: facId, name: prior.facility.name || 'Facility' });
      }
    }
  };

  // 5. Fetch time slots once facility + date chosen
  useEffect(() => {
    if (!facilityId || !date) {
      setAvailableSlots([]);
      setTime('');
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);

    axiosClient
      .get('/healthcare-workers', {
        params: { facilityId },
      })
      .then((res) => {
        if (cancelled) return;
        const workers: Doctor[] = res.data?.healthcareWorkers || res.data?.workers || res.data?.data || [];
        // Union all doctors' working intervals for the chosen weekday
        const day = getDayName(date).toLowerCase();
        const slotSet = new Set<string>();
        workers.forEach((doc) => {
          const schedule = doc.availability || doc.workingHours || [];
          schedule.forEach((s) => {
            const slotDay = String(s.dayOfWeek || s.weekday || '').toLowerCase();
            if (slotDay !== day) return;
            const start = s.startTime || s.start || '08:00';
            const end = s.endTime || s.end || '17:00';
            generateSlots(start, end).forEach((t) => slotSet.add(t));
          });
        });
        setAvailableSlots(Array.from(slotSet).sort());
      })
      .catch(() => setAvailableSlots([]))
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [facilityId, date]);

  // 6. Fetch doctors ONLY when facility + date + time are chosen
  useEffect(() => {
    if (!facilityId || !date || !time) {
      setDoctors([]);
      setDoctorId('');
      return;
    }
    let cancelled = false;
    setLoadingDoctors(true);

    const specialtyFilter = APPOINTMENT_SPECIALTY_MAP[appointmentType] || [];

    axiosClient
      .get('/healthcare-workers', { params: { facilityId } })
      .then((res) => {
        if (cancelled) return;
        const workers: Doctor[] = res.data?.healthcareWorkers || res.data?.workers || res.data?.data || [];
        const filtered = workers.filter((doc) => {
          // Check working schedule covers selected date & time
          if (!doctorWorksAt(doc, date, time)) return false;
          // Check specialty matches appointment type (if mapping exists)
          if (specialtyFilter.length > 0) {
            const spec = String(doc.specialty || '').toLowerCase();
            if (!specialtyFilter.some((allowed) => spec.includes(allowed))) return false;
          }
          return true;
        });
        setDoctors(filtered);

        // If this was a Follow-up and prior doctor is still available, preselect them
        if (appointmentType === 'Follow-up' && selectedPriorId) {
          const prior = priorAppointments.find((p) => p._id === selectedPriorId);
          const priorDoctorName = prior?.doctor?.fullName || prior?.doctor?.user?.fullName;
          const match = filtered.find(
            (d) => (d.fullName || d.user?.fullName) === priorDoctorName
          );
          if (match) setDoctorId(match._id);
        }
      })
      .catch(() => setDoctors([]))
      .finally(() => {
        if (!cancelled) setLoadingDoctors(false);
      });

    return () => {
      cancelled = true;
    };
  }, [facilityId, date, time, appointmentType, selectedPriorId, priorAppointments]);

  const handleDateChange = (newDate: string) => {
    setDate(newDate);
    setTime('');
    setDoctorId('');
  };

  const handleTimeChange = (newTime: string) => {
    setTime(newTime);
    setDoctorId('');
  };

  const handleFacilitySelect = (id: string) => {
    setFacilityId(id);
    const match = facilities.find((f) => f._id === id) || null;
    setSelectedFacility(match);
    setDate('');
    setTime('');
    setDoctorId('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!appointmentType) return toast.error('Please select an appointment type.');
    if (!facilityId) return toast.error('Please select a facility.');
    if (appointmentType === 'Follow-up' && !selectedPriorId) {
      return toast.error('Please select which prior appointment this follow-up is for.');
    }
    if (!date) return toast.error('Please pick a date.');
    if (!time) return toast.error('Please pick a time slot.');
    if (!doctorId) return toast.error('Please select an available doctor.');

    setSubmitting(true);
    try {
      // Embed follow-up reference in reason text if applicable
      let finalReason = notes.trim();
      if (appointmentType === 'Follow-up' && selectedPriorId) {
        const prior = priorAppointments.find((p) => p._id === selectedPriorId);
        if (prior) {
          const priorDate = new Date(prior.scheduledAt || prior.appointmentDate || prior.date || '');
          const dateLabel = isNaN(priorDate.getTime())
            ? ''
            : priorDate.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });
          const docName = prior.doctor?.fullName || prior.doctor?.user?.fullName || '';
          const ref = [
            prior.reference || prior._id.slice(-6).toUpperCase(),
            prior.appointmentType || 'Prior visit',
            dateLabel,
            docName,
          ]
            .filter(Boolean)
            .join(' · ');
          finalReason = `Follow-up (${ref})${finalReason ? ` — ${finalReason}` : ''}`;
        }
      }

      const scheduledAt = new Date(`${date}T${time}:00`).toISOString();

      const res = await axiosClient.post('/appointments', {
        facilityId,
        doctorId,
        appointmentType,
        scheduledAt,
        reason: finalReason || appointmentType,
      });

      const appt = res.data?.appointment || res.data?.data;
      const apptId = appt?._id || appt?.id || 'new';
      toast.success('Appointment booked!');
      navigate(`/patient/booking-confirmed/${apptId}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];
  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d] transition-all disabled:bg-gray-50 disabled:text-gray-400';

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#004D40]">Book an appointment</h1>
        <p className="text-sm text-gray-500 mt-1">
          Choose how and when you'd like to meet your care team.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#E6F4F1] p-6 space-y-6">
        {/* 1. APPOINTMENT TYPE */}
        <div>
          <label className="block text-sm font-semibold text-[#004D40] mb-2">
            1. Appointment type
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {APPOINTMENT_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setAppointmentType(type);
                  if (type !== 'Follow-up') setSelectedPriorId('');
                }}
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                  appointmentType === type
                    ? 'bg-[#00765d] text-white border-[#00765d]'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-[#00765d]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
          {!appointmentType && (
            <p className="text-xs text-gray-400 mt-1.5">Pick an appointment type to continue.</p>
          )}
        </div>

        {/* FOLLOW-UP PRIOR APPOINTMENT PICKER */}
        {appointmentType === 'Follow-up' && (
          <div className="bg-[#FFF7F0] border border-[#E29A6A]/40 rounded-xl p-4 space-y-2">
            <label className="block text-sm font-semibold text-[#004D40]">
              Which prior appointment is this follow-up for?
            </label>
            {loadingPriors ? (
              <p className="text-xs text-gray-500 flex items-center gap-1.5">
                <Loader2 className="animate-spin" size={14} /> Loading prior visits...
              </p>
            ) : priorAppointments.length === 0 ? (
              <p className="text-xs text-gray-500">
                No attended or missed appointments found to follow up on.
              </p>
            ) : (
              <select
                value={selectedPriorId}
                onChange={(e) => handleSelectPrior(e.target.value)}
                className={inputClass}
                required
              >
                <option value="">Select prior appointment...</option>
                {priorAppointments.map((p) => {
                  const ref = p.reference || `MC-${p._id.slice(-4).toUpperCase()}`;
                  const d = new Date(p.scheduledAt || p.appointmentDate || p.date || '');
                  const dateStr = isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB');
                  const doc = p.doctor?.fullName || p.doctor?.user?.fullName || 'Doctor';
                  return (
                    <option key={p._id} value={p._id}>
                      {ref} · {p.appointmentType || p.reason || 'Visit'} · {dateStr} · {doc} · {p.status}
                    </option>
                  );
                })}
              </select>
            )}
          </div>
        )}

        {/* 2. FACILITY (auto-fetched from sign-up, or selectable) */}
        <div>
          <label className="block text-sm font-semibold text-[#004D40] mb-2">
            2. Facility
          </label>

          {facilityLocked && selectedFacility ? (
            <div className="flex items-center justify-between gap-3 bg-[#E6F4F1] border border-[#00765d]/20 rounded-xl px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-[#00765d] shrink-0">
                  <Building2 size={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#004D40] truncate">
                    {selectedFacility.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    Auto-filled from your sign-up details
                    {selectedFacility.address ? ` · ${selectedFacility.address}` : ''}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#00765d] shrink-0">
                <CheckCircle2 size={14} /> Assigned
              </span>
            </div>
          ) : facilityLocked && facilityId ? (
            <div className="flex items-center justify-between bg-[#E6F4F1] border border-[#00765d]/20 rounded-xl px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#004D40]">
                <Building2 size={18} className="text-[#00765d]" />
                Loading assigned facility...
              </div>
              <Loader2 size={16} className="animate-spin text-[#00765d]" />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">State</label>
                  <select
                    value={state}
                    onChange={(e) => {
                      setState(e.target.value);
                      setLga('');
                      setFacilityId('');
                      setSelectedFacility(null);
                    }}
                    className={inputClass}
                  >
                    <option value="">Select state...</option>
                    {NIGERIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">LGA</label>
                  <select
                    value={lga}
                    onChange={(e) => {
                      setLga(e.target.value);
                      setFacilityId('');
                      setSelectedFacility(null);
                    }}
                    disabled={!state}
                    className={inputClass}
                  >
                    <option value="">
                      {state ? 'Select LGA...' : 'Select state first...'}
                    </option>
                    {lgas.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>
              </div>

              <select
                value={facilityId}
                onChange={(e) => handleFacilitySelect(e.target.value)}
                disabled={!lga || loadingFacilities}
                className={inputClass}
                required
              >
                <option value="">
                  {!lga
                    ? 'Select an LGA first...'
                    : loadingFacilities
                      ? 'Loading facilities...'
                      : facilities.length === 0
                        ? 'No facilities found in this LGA'
                        : 'Select facility...'}
                </option>
                {facilities.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.name}{f.address ? ` — ${f.address}` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* 3. DATE */}
        <div>
          <label className="block text-sm font-semibold text-[#004D40] mb-2">
            3. Date
          </label>
          <div className="relative">
            <Calendar
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <input
              type="date"
              min={today}
              value={date}
              onChange={(e) => handleDateChange(e.target.value)}
              disabled={!facilityId}
              className={`${inputClass} pl-9`}
              required
            />
          </div>
          {!facilityId && (
            <p className="text-xs text-gray-400 mt-1">Confirm a facility first.</p>
          )}
        </div>

        {/* 4. TIME SLOT */}
        <div>
          <label className="block text-sm font-semibold text-[#004D40] mb-2">
            4. Time slot
          </label>
          {!date ? (
            <p className="text-xs text-gray-400">Pick a date first to see available times.</p>
          ) : loadingSlots ? (
            <p className="text-xs text-gray-500 flex items-center gap-1.5">
              <Loader2 className="animate-spin" size={14} /> Checking available slots...
            </p>
          ) : availableSlots.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-[#E29A6A] bg-[#FFF7F0] rounded-lg px-3 py-2">
              <AlertCircle size={14} /> No working hours found for this date. Try another day.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {availableSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => handleTimeChange(slot)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all flex items-center justify-center gap-1 ${
                    time === slot
                      ? 'bg-[#00765d] text-white border-[#00765d]'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-[#00765d]'
                  }`}
                >
                  <Clock size={12} /> {slot}
                </button>
              ))}
            </div>
          )}
          {date && !time && availableSlots.length > 0 && (
            <p className="text-xs text-gray-400 mt-1.5">
              Pick a time slot, then available doctors will appear.
            </p>
          )}
        </div>

        {/* 5. DOCTOR */}
        <div>
          <label className="block text-sm font-semibold text-[#004D40] mb-2">
            5. Doctor
          </label>
          {!date || !time ? (
            <p className="text-xs text-gray-400">
              Pick a date and time first to see doctors available then.
            </p>
          ) : loadingDoctors ? (
            <p className="text-xs text-gray-500 flex items-center gap-1.5">
              <Loader2 className="animate-spin" size={14} /> Finding available doctors...
            </p>
          ) : doctors.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">
              <AlertCircle size={14} /> No doctors match this specialty and time. Try another slot.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {doctors.map((doc) => {
                const name = doc.fullName || doc.user?.fullName || 'Doctor';
                const active = doctorId === doc._id;
                return (
                  <button
                    key={doc._id}
                    type="button"
                    onClick={() => setDoctorId(doc._id)}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-[#E6F4F1] border-[#00765d]'
                        : 'bg-white border-gray-200 hover:border-[#00765d]'
                    }`}
                  >
                    <span className="w-10 h-10 rounded-full bg-[#00765d]/10 text-[#00765d] font-bold flex items-center justify-center shrink-0">
                      {name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#004D40] truncate">Dr. {name}</p>
                      <p className="text-xs text-gray-500 truncate">
                        {doc.specialty || 'General care'}
                      </p>
                    </div>
                    {active && <CheckCircle2 size={18} className="text-[#00765d] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* NOTES */}
        <div>
          <label className="block text-sm font-semibold text-[#004D40] mb-1.5">
            Notes for your doctor (optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Briefly describe your symptoms or reason for visit..."
            className={inputClass}
          />
        </div>

        {/* SUBMIT */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="bg-[#00765d] hover:bg-[#00614d] text-white text-sm font-semibold px-6 py-3 rounded-lg transition-all disabled:opacity-60 flex items-center gap-2"
          >
            {submitting ? (
              <Loader2 className="animate-spin" size={16} />
            ) : (
              <>
                Confirm booking <ChevronRight size={16} />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}