import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  ChevronRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MapPin,
} from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../api/axiosClient';
import { NIGERIAN_STATES, getLgasForState } from '../data/nigerianLgas';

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
  addressText?: string;
  city?: string;
  lga?: string;
  state?: string;
  proximity?: 'same_lga' | 'closest_lga' | 'state_general';
  distance?: number;
};

type WorkingDay = { start?: string; end?: string; isAvailable?: boolean };

type Doctor = {
  _id: string;
  user?: { fullName?: string; email?: string; phone?: string; isActive?: boolean };
  fullName?: string;
  specialty?: string;
  availabilityStatus?: 'AVAILABLE' | 'UNAVAILABLE' | string;
  workingHours?: Record<string, WorkingDay> & { [key: string]: any };
  availability?: Array<{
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

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function getDayName(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return '';
  return DAY_NAMES[d.getDay()];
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

function getDoctorIntervalsForDay(doctor: Doctor, dayKey: string): Array<{ start: string; end: string }> {
  if (doctor.availabilityStatus && doctor.availabilityStatus !== 'AVAILABLE') return [];

  const intervals: Array<{ start: string; end: string }> = [];
  const wh = doctor.workingHours;
  const hasWorkingHours =
    wh && typeof wh === 'object' && !Array.isArray(wh) && Object.keys(wh).length > 0;

  if (hasWorkingHours) {
    const entry = wh[dayKey];
    if (entry && entry.isAvailable) {
      intervals.push({ start: entry.start || '08:00', end: entry.end || '17:00' });
    }
  } else {
    intervals.push({ start: '08:00', end: '17:00' });
  }

  if (Array.isArray(doctor.availability)) {
    doctor.availability.forEach((slot) => {
      const d = String(slot.dayOfWeek || slot.weekday || '').toLowerCase();
      if (d === dayKey) {
        intervals.push({
          start: slot.startTime || slot.start || '08:00',
          end: slot.endTime || slot.end || '17:00',
        });
      }
    });
  }

  return intervals;
}

function doctorWorksAt(doctor: Doctor, dateStr: string, timeStr: string): boolean {
  if (!dateStr || !timeStr) return false;
  const day = getDayName(dateStr);
  if (!day) return false;
  const intervals = getDoctorIntervalsForDay(doctor, day);
  if (intervals.length === 0) return false;
  const selectedMin = timeToMinutes(timeStr);
  return intervals.some(({ start, end }) => {
    const s = timeToMinutes(start);
    const e = timeToMinutes(end);
    return selectedMin >= s && selectedMin < e;
  });
}

// Normalize Nigerian state names so "FCT - Abuja", "FCT", "Abuja", "FCT State" all match
function normalizeState(st?: string): string {
  if (!st) return '';
  const clean = st.toLowerCase().trim();
  if (
    clean.includes('fct') ||
    clean.includes('abuja') ||
    clean.includes('federal capital')
  ) {
    return 'fct';
  }
  return clean
    .replace(/\s+state$/i, '')
    .replace(/^fct\s*-\s*/i, '')
    .trim();
}

function normalizeLgaName(v?: string): string {
  if (!v) return '';
  return v
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s+municipal$/i, ' municipal')
    .trim();
}

function normalizeFacility(f: any): Facility {
  const addrObj = typeof f?.address === 'object' && f?.address !== null ? f.address : null;
  const rawAddr = typeof f?.address === 'string' ? f.address.trim() : '';
  // If address is a single string like "Abuja, FCT", split city/state intelligently
  let parsedCity = '';
  let parsedState = '';
  if (rawAddr && !addrObj) {
    const parts = rawAddr.split(',').map((p: string) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      parsedCity = parts[0];
      parsedState = parts[parts.length - 1];
    } else if (parts.length === 1) {
      parsedState = parts[0];
    }
  }

  const city = String(f?.city || addrObj?.city || addrObj?.lga || parsedCity || '');
  const lga = String(addrObj?.lga || f?.lga || addrObj?.city || f?.city || parsedCity || '');
  const st = String(f?.state || addrObj?.state || parsedState || '');

  const addressText =
    rawAddr || [city, st].filter(Boolean).join(', ') || undefined;

  return {
    _id: String(f?._id || f?.id || ''),
    name: String(f?.name || 'Healthcare Facility'),
    addressText,
    city,
    lga,
    state: st,
  };
}

function extractList(resData: any): any[] {
  if (Array.isArray(resData)) return resData;
  if (Array.isArray(resData?.facilities)) return resData.facilities;
  if (Array.isArray(resData?.healthcareWorkers)) return resData.healthcareWorkers;
  if (Array.isArray(resData?.workers)) return resData.workers;
  if (Array.isArray(resData?.doctors)) return resData.doctors;
  if (Array.isArray(resData?.data)) return resData.data;
  return [];
}

function isPastSlot(dateStr: string, timeStr: string): boolean {
  if (!dateStr || !timeStr) return false;
  const candidate = new Date(`${dateStr}T${timeStr}:00`);
  if (isNaN(candidate.getTime())) return false;
  return candidate.getTime() <= Date.now();
}

export default function BookAppointment() {
  const navigate = useNavigate();

  const cachedUser = useMemo<Record<string, any>>(() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_user') || '{}');
    } catch {
      return {};
    }
  }, []);

  const [appointmentType, setAppointmentType] = useState('');
  const [facilityId, setFacilityId] = useState<string>('');
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);

  const [state, setState] = useState<string>(String(cachedUser?.state || ''));
  const [lga, setLga] = useState<string>(String(cachedUser?.city || cachedUser?.lga || ''));
  const [allFacilities, setAllFacilities] = useState<Facility[]>([]);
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

  const lgas: string[] = getLgasForState(state);

  // 1. Hydrate latest user from /auth/me
  useEffect(() => {
    let cancelled = false;
    axiosClient
      .get('/auth/me')
      .then((res: any) => {
        if (cancelled) return;
        const u = res.data?.user;
        if (!u) return;
        localStorage.setItem('mamacare_user', JSON.stringify(u));

        setState((prev) => prev || String(u.state || ''));
        setLga((prev) => prev || String(u.city || u.lga || ''));

        const f = u.facility;
        if (f && typeof f === 'object' && (f._id || f.id)) {
          const fac = normalizeFacility(f);
          setFacilityId(fac._id);
          setSelectedFacility(fac);
        } else if (typeof f === 'string' && f) {
          setFacilityId(f);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Fetch all active facilities once
  useEffect(() => {
    let cancelled = false;
    setLoadingFacilities(true);
    axiosClient
      .get('/facilities', { params: { includeInactive: true } })
      .then((res: any) => {
        if (cancelled) return;
        const list: Facility[] = extractList(res.data)
          .map(normalizeFacility)
          .filter((f) => f._id);
        setAllFacilities(list);

        setSelectedFacility((prev) => {
          if (prev && prev.name) return prev;
          if (facilityId) {
            const match = list.find((f) => f._id === facilityId);
            if (match) return match;
          }
          return prev;
        });
      })
      .catch(() => {
        if (!cancelled) setAllFacilities([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingFacilities(false);
      });

    return () => {
      cancelled = true;
    };
  }, [facilityId]);

  // 3. Rank facilities strictly within the patient's state by LGA:
  //    Your LGA -> Closest to LGA -> State in general (NO outside state)
  const rankedFacilities = useMemo<Facility[]>(() => {
    const sNorm = normalizeState(state);
    const lNorm = normalizeLgaName(lga);
    const stateLgaList: string[] = getLgasForState(state);
    const stateLgaLower = stateLgaList.map((x) => normalizeLgaName(x));
    const patientLgaIdx = lNorm ? stateLgaLower.indexOf(lNorm) : -1;

    // Step 1: Keep only facilities in the selected state (if state selected)
    let pool = allFacilities;
    if (sNorm) {
      const inState = allFacilities.filter((f) => {
        const fStateNorm = normalizeState(f.state);
        const addrNorm = normalizeState(f.addressText || '');
        return (
          (fStateNorm && fStateNorm === sNorm) ||
          (addrNorm && addrNorm.includes(sNorm))
        );
      });
      if (inState.length > 0) {
        pool = inState;
      }
    }

    // Step 2: Classify by LGA proximity within that state
    const enriched: Facility[] = pool.map((f) => {
      const fCityNorm = normalizeLgaName(f.city);
      const fLgaNorm = normalizeLgaName(f.lga);
      const fAddrNorm = normalizeLgaName(f.addressText || '');

      const sameLga =
        Boolean(lNorm) &&
        (fCityNorm === lNorm ||
          fLgaNorm === lNorm ||
          fAddrNorm.startsWith(lNorm));

      if (sameLga) {
        return { ...f, proximity: 'same_lga', distance: 0 };
      }

      const facLga = fLgaNorm || fCityNorm;
      const facIdx = patientLgaIdx >= 0 ? stateLgaLower.indexOf(facLga) : -1;
      const distance = facIdx >= 0 ? Math.abs(facIdx - patientLgaIdx) : 999;

      return {
        ...f,
        proximity: distance <= 3 ? 'closest_lga' : 'state_general',
        distance,
      };
    });

    const order: Record<string, number> = {
      same_lga: 0,
      closest_lga: 1,
      state_general: 2,
    };

    return enriched.sort((a, b) => {
      const pa = order[a.proximity || 'state_general'];
      const pb = order[b.proximity || 'state_general'];
      if (pa !== pb) return pa - pb;
      const da = a.distance ?? 9999;
      const db = b.distance ?? 9999;
      if (da !== db) return da - db;
      return a.name.localeCompare(b.name);
    });
  }, [allFacilities, state, lga]);

  const sameLgaFacilities = rankedFacilities.filter((f) => f.proximity === 'same_lga');
  const closestLgaFacilities = rankedFacilities.filter((f) => f.proximity === 'closest_lga');
  const stateGeneralFacilities = rankedFacilities.filter((f) => f.proximity === 'state_general');

  // Keep selectedFacility in sync with ranked list so its badge is accurate
  useEffect(() => {
    if (!facilityId) return;
    const match = rankedFacilities.find((f) => f._id === facilityId);
    if (match) setSelectedFacility(match);
  }, [facilityId, rankedFacilities]);

  // 4. Follow-up prior appointments
  useEffect(() => {
    if (appointmentType !== 'Follow-up') return;
    setLoadingPriors(true);
    axiosClient
      .get('/appointments/my-appointments')
      .then((res: any) => {
        const list: PriorAppointment[] = res.data?.appointments || res.data?.data || [];
        const eligible = (Array.isArray(list) ? list : []).filter(
          (a) => a.status === 'ATTENDED' || a.status === 'MISSED'
        );
        setPriorAppointments(eligible);
      })
      .catch(() => setPriorAppointments([]))
      .finally(() => setLoadingPriors(false));
  }, [appointmentType]);

  const handleSelectPrior = (priorId: string) => {
    setSelectedPriorId(priorId);
    const prior = priorAppointments.find((p) => p._id === priorId);
    if (!prior) return;
    const facObj = typeof prior.facility === 'object' ? prior.facility : null;
    const facId = facObj?._id || (typeof prior.facility === 'string' ? prior.facility : '');
    if (facId) {
      setFacilityId(facId);
      const match = allFacilities.find((f) => f._id === facId);
      if (facObj) setSelectedFacility(normalizeFacility(facObj));
      else if (match) setSelectedFacility(match);
    }
  };

  // 5. Time slots
  useEffect(() => {
    if (!facilityId || !date) {
      setAvailableSlots([]);
      setTime('');
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);

    axiosClient
      .get('/healthcare-workers', { params: { facilityId } })
      .then((res: any) => {
        if (cancelled) return;
        const workers: Doctor[] = extractList(res.data);
        const day = getDayName(date);
        const slotSet = new Set<string>();

        workers.forEach((doc) => {
          if (doc.user && doc.user.isActive === false) return;
          const intervals = getDoctorIntervalsForDay(doc, day);
          intervals.forEach(({ start, end }) => {
            generateSlots(start, end).forEach((t) => {
              if (!isPastSlot(date, t)) slotSet.add(t);
            });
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

  // 6. Doctors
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
      .then((res: any) => {
        if (cancelled) return;
        const workers: Doctor[] = extractList(res.data);

        const filtered = workers.filter((doc) => {
          if (doc.user && doc.user.isActive === false) return false;
          if (doc.availabilityStatus && doc.availabilityStatus !== 'AVAILABLE') return false;
          if (!doctorWorksAt(doc, date, time)) return false;
          if (specialtyFilter.length > 0) {
            const spec = String(doc.specialty || '').toLowerCase();
            if (!specialtyFilter.some((allowed) => spec.includes(allowed))) return false;
          }
          return true;
        });

        setDoctors(filtered);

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
    if (isPastSlot(date, newTime)) {
      toast.error('Please pick a time later than the current time.');
      return;
    }
    setTime(newTime);
    setDoctorId('');
  };

  const handleFacilitySelect = (id: string) => {
    setFacilityId(id);
    const match =
      rankedFacilities.find((f) => f._id === id) ||
      allFacilities.find((f) => f._id === id) ||
      null;
    setSelectedFacility(match);
    setDate('');
    setTime('');
    setDoctorId('');

    if (id) {
      axiosClient
        .patch('/auth/profile', { facilityId: id })
        .then((res: any) => {
          if (res.data?.user) {
            localStorage.setItem('mamacare_user', JSON.stringify(res.data.user));
            window.dispatchEvent(new CustomEvent('mamacare:user-updated'));
          }
        })
        .catch(() => {});
    }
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
    if (isPastSlot(date, time)) {
      return toast.error('Selected time is in the past. Please pick a future time slot.');
    }
    if (!doctorId) return toast.error('Please select an available doctor.');

    setSubmitting(true);
    try {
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
        healthcareWorkerId: doctorId,
        appointmentType,
        scheduledAt,
        reason: finalReason || appointmentType,
      });

      const appt = res.data?.appointment || res.data?.data;
      const apptId = appt?._id || appt?.id || 'new';
      toast.success('Appointment confirmed!');
      navigate(`/patient/booking-confirmed/${apptId}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const proximityLabel = (f: Facility | null) => {
    if (!f || !f.proximity) return '';
    switch (f.proximity) {
      case 'same_lga':
        return ' · Your LGA';
      case 'closest_lga':
        return ' · Closest to your LGA';
      case 'state_general':
        return ` · In ${state || 'your state'}`;
      default:
        return '';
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

        {/* FOLLOW-UP PICKER */}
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

        {/* 2. FACILITY */}
        <div>
          <label className="block text-sm font-semibold text-[#004D40] mb-2">
            2. Facility
          </label>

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
                  {NIGERIAN_STATES.map((s: string) => (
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
                  {lgas.map((item: string) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Choose a healthcare facility
              </label>
              <select
                value={facilityId}
                onChange={(e) => handleFacilitySelect(e.target.value)}
                disabled={!state || loadingFacilities}
                className={inputClass}
                required
              >
                <option value="">
                  {!state
                    ? 'Select a state first...'
                    : loadingFacilities
                      ? 'Loading facilities...'
                      : rankedFacilities.length === 0
                        ? 'No facilities available in this state'
                        : 'Select facility...'}
                </option>

                {sameLgaFacilities.length > 0 && (
                  <optgroup label={`Your LGA (${lga})`}>
                    {sameLgaFacilities.map((f) => (
                      <option key={f._id} value={f._id}>
                        {f.name}{f.addressText ? ` — ${f.addressText}` : ''}
                      </option>
                    ))}
                  </optgroup>
                )}

                {closestLgaFacilities.length > 0 && (
                  <optgroup label={`Closest to your LGA (${lga})`}>
                    {closestLgaFacilities.map((f) => (
                      <option key={f._id} value={f._id}>
                        {f.name}{f.addressText ? ` — ${f.addressText}` : ''}
                      </option>
                    ))}
                  </optgroup>
                )}

                {stateGeneralFacilities.length > 0 && (
                  <optgroup label={`State in general (${state})`}>
                    {stateGeneralFacilities.map((f) => (
                      <option key={f._id} value={f._id}>
                        {f.name}{f.addressText ? ` — ${f.addressText}` : ''}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {selectedFacility && (
                <div className="mt-2 bg-[#E6F4F1] border border-[#00765d]/20 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin size={14} className="text-[#00765d] shrink-0" />
                    <span className="text-xs font-semibold text-[#004D40] truncate">
                      {selectedFacility.name}
                      {proximityLabel(selectedFacility)}
                    </span>
                  </div>
                  <CheckCircle2 size={14} className="text-[#00765d] shrink-0" />
                </div>
              )}
            </div>
          </div>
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
              <AlertCircle size={14} /> No available time slots for this date. Try another day.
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
              <AlertCircle size={14} /> No doctors are available at this time for the selected specialty.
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