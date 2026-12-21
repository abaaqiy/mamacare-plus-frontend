import { useState, useEffect, useMemo } from 'react';
import { Loader2, Save, User, Phone, MapPin, Calendar, HeartPulse, Bell, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../../api/axiosClient';
import { NIGERIAN_STATES, getLgasForState } from '../../data/nigerianLgas';

const COMM_CHANNELS = ['SMS', 'Email', 'WhatsApp', 'Phone call'];
const HEALTH_TOPICS = [
  'Pregnancy health tips',
  'Antenatal care',
  'Nutrition and wellness',
  'Breastfeeding guidance',
];
const MATERNAL_STATUSES = [
  'Currently Pregnant',
  'Recently given birth',
  'Currently Breastfeeding',
  'Pregnant and Breastfeeding',
];

type FacilityOption = {
  _id: string;
  name: string;
  addressText?: string;
  city?: string;
  lga?: string;
  state?: string;
  proximity?: 'same_lga' | 'closest_lga' | 'state_general';
  distance?: number;
};

function calculateAge(dob: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 0 && age <= 120 ? age : null;
}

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

function normalizeFacility(f: any): FacilityOption {
  const addrObj = typeof f?.address === 'object' && f?.address !== null ? f.address : null;
  const rawAddr = typeof f?.address === 'string' ? f.address.trim() : '';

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

export default function PatientProfile() {
  const cachedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_user') || '{}');
    } catch {
      return {};
    }
  })();

  const onboarding = (() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_onboarding_data') || '{}');
    } catch {
      return {};
    }
  })();

  const initialFacilityId =
    typeof cachedUser.facility === 'object' && cachedUser.facility?._id
      ? cachedUser.facility._id
      : cachedUser.facility || '';

  const [formData, setFormData] = useState({
    fullName: cachedUser.fullName || onboarding.fullName || '',
    phone: cachedUser.phone || onboarding.phone || '',
    dateOfBirth: cachedUser.dateOfBirth || onboarding.dateOfBirth || '',
    state: cachedUser.state || '',
    lga: cachedUser.lga || cachedUser.city || onboarding.location || '',
    facilityId: initialFacilityId,
    maternalStatus: cachedUser.maternalStatus || onboarding.maternalStatus || '',
    weeksPregnant:
      cachedUser.weeksPregnant !== undefined && cachedUser.weeksPregnant !== null
        ? String(cachedUser.weeksPregnant)
        : onboarding.weeksPregnant
          ? String(onboarding.weeksPregnant)
          : '',
    preferredChannel: cachedUser.preferredChannel || onboarding.preferredChannel || '',
    healthTopics: (cachedUser.healthTopics || onboarding.healthTopics || []) as string[],
  });

  const [allFacilities, setAllFacilities] = useState<FacilityOption[]>([]);
  const [loadingFacilities, setLoadingFacilities] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Hydrate fresh user from /auth/me
  useEffect(() => {
    axiosClient
      .get('/auth/me')
      .then((res: any) => {
        const user = res.data?.user;
        if (!user) return;
        localStorage.setItem('mamacare_user', JSON.stringify(user));
        setFormData((prev) => ({
          ...prev,
          fullName: user.fullName || prev.fullName,
          phone: user.phone || prev.phone,
          dateOfBirth: user.dateOfBirth || prev.dateOfBirth,
          state: user.state || prev.state,
          lga: user.city || user.lga || prev.lga,
          facilityId:
            typeof user.facility === 'object' && user.facility?._id
              ? user.facility._id
              : user.facility || prev.facilityId,
          maternalStatus: user.maternalStatus || prev.maternalStatus,
          weeksPregnant:
            user.weeksPregnant !== undefined && user.weeksPregnant !== null
              ? String(user.weeksPregnant)
              : prev.weeksPregnant,
          preferredChannel: user.preferredChannel || prev.preferredChannel,
          healthTopics: user.healthTopics?.length ? user.healthTopics : prev.healthTopics,
        }));
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  // Fetch all active facilities once
  useEffect(() => {
    let cancelled = false;
    setLoadingFacilities(true);
    axiosClient
      .get('/facilities', { params: { includeInactive: true } })
      .then((res: any) => {
        if (cancelled) return;
        const raw = res.data?.facilities || res.data?.data || res.data || [];
        const list: FacilityOption[] = (Array.isArray(raw) ? raw : [])
          .map(normalizeFacility)
          .filter((f) => f._id);
        setAllFacilities(list);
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
  }, []);

  // Rank facilities strictly within the patient's state by LGA:
  // Your LGA -> Closest to LGA -> State in general (no outside state)
  const rankedFacilities = useMemo<FacilityOption[]>(() => {
    const sNorm = normalizeState(formData.state);
    const lNorm = normalizeLgaName(formData.lga);
    const stateLgaList: string[] = getLgasForState(formData.state);
    const stateLgaLower = stateLgaList.map((x) => normalizeLgaName(x));
    const patientLgaIdx = lNorm ? stateLgaLower.indexOf(lNorm) : -1;

    // Filter to the patient's state if selected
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

    const enriched: FacilityOption[] = pool.map((f) => {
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
      return String(a.name).localeCompare(String(b.name));
    });
  }, [allFacilities, formData.state, formData.lga]);

  const sameLgaFacilities = rankedFacilities.filter((f) => f.proximity === 'same_lga');
  const closestLgaFacilities = rankedFacilities.filter((f) => f.proximity === 'closest_lga');
  const stateGeneralFacilities = rankedFacilities.filter((f) => f.proximity === 'state_general');

  const calculatedAge = useMemo(() => calculateAge(formData.dateOfBirth), [formData.dateOfBirth]);
  const lgas: string[] = getLgasForState(formData.state);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'state' ? { lga: '', facilityId: '' } : {}),
      ...(name === 'lga' ? { facilityId: '' } : {}),
    }));
  };

  const toggleTopic = (topic: string) => {
    setFormData((prev) => ({
      ...prev,
      healthTopics: prev.healthTopics.includes(topic)
        ? prev.healthTopics.filter((t) => t !== topic)
        : [...prev.healthTopics, topic],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim()) return toast.error('Full name is required.');
    if (formData.dateOfBirth && calculatedAge === null) {
      return toast.error('Please enter a valid date of birth.');
    }

    setIsSaving(true);
    try {
      const payload: any = {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim() || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        age: calculatedAge ?? undefined,
        state: formData.state || undefined,
        city: formData.lga || undefined,
        facilityId: formData.facilityId || '',
        maternalStatus: formData.maternalStatus || undefined,
        weeksPregnant: formData.weeksPregnant ? Number(formData.weeksPregnant) : undefined,
        preferredChannel: formData.preferredChannel || undefined,
        healthTopics: formData.healthTopics,
      };

      const res = await axiosClient.patch('/auth/profile', payload);
      const updatedUser = res.data?.user;

      const nextUser = { ...cachedUser, ...(updatedUser || payload) };
      localStorage.setItem('mamacare_user', JSON.stringify(nextUser));
      localStorage.setItem(
        'mamacare_onboarding_data',
        JSON.stringify({
          ...onboarding,
          fullName: payload.fullName,
          phone: payload.phone,
          dateOfBirth: payload.dateOfBirth,
          age: payload.age,
          location: payload.city,
          maternalStatus: payload.maternalStatus,
          weeksPregnant: payload.weeksPregnant,
          preferredChannel: payload.preferredChannel,
          healthTopics: payload.healthTopics,
        })
      );

      window.dispatchEvent(new CustomEvent('mamacare:user-updated'));
      toast.success('Profile updated successfully.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d] transition-all disabled:bg-gray-50 disabled:text-gray-400';
  const labelClass = 'block text-sm font-semibold text-gray-800 mb-1.5';

  if (isLoading) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10 flex items-center justify-center text-gray-500 gap-2">
        <Loader2 className="animate-spin" size={18} /> Loading your profile...
      </div>
    );
  }

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#004D40]">My Profile</h1>
        <p className="text-sm text-gray-500 mt-1">
          Update your personal, maternal, facility, and communication preferences.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <div className="bg-white rounded-2xl border border-[#E6F4F1] p-6 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <User className="text-[#00765d]" size={18} />
            <h2 className="text-base font-semibold text-[#004D40]">Personal Information</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Full Name</label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>Phone Number</label>
              <div className="relative">
                <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className={`${inputClass} pl-9`}
                  placeholder="08012345678"
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Date of Birth</label>
              <div className="relative">
                <Calendar
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={handleChange}
                  className={`${inputClass} pl-9`}
                />
              </div>
              {calculatedAge !== null && (
                <p className="text-xs text-[#00765d] font-medium mt-1.5">
                  Calculated Age: {calculatedAge} {calculatedAge === 1 ? 'year' : 'years'}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>State</label>
              <select
                name="state"
                value={formData.state}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Select state...</option>
                {NIGERIAN_STATES.map((s: string) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>LGA</label>
              <div className="relative">
                <MapPin
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
                <select
                  name="lga"
                  value={formData.lga}
                  onChange={handleChange}
                  className={`${inputClass} pl-9`}
                  disabled={!formData.state}
                >
                  <option value="">
                    {formData.state ? 'Select LGA...' : 'Select state first...'}
                  </option>
                  {lgas.map((lga: string) => (
                    <option key={lga} value={lga}>{lga}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Facility Assignment — Editable by Patient, grouped by LGA within state */}
        <div className="bg-white rounded-2xl border border-[#E6F4F1] p-6 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="text-[#00765d]" size={18} />
            <h2 className="text-base font-semibold text-[#004D40]">Assigned Healthcare Facility</h2>
          </div>

          <div>
            <label className={labelClass}>Healthcare Facility</label>
            <select
              name="facilityId"
              value={formData.facilityId}
              onChange={handleChange}
              disabled={loadingFacilities}
              className={inputClass}
            >
              <option value="">
                {loadingFacilities
                  ? 'Loading facilities...'
                  : rankedFacilities.length === 0
                    ? 'No facilities available in this state'
                    : 'Select facility...'}
              </option>

              {sameLgaFacilities.length > 0 && (
                <optgroup label={`Your LGA (${formData.lga})`}>
                  {sameLgaFacilities.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name}{f.addressText ? ` — ${f.addressText}` : ''}
                    </option>
                  ))}
                </optgroup>
              )}

              {closestLgaFacilities.length > 0 && (
                <optgroup label={`Closest to your LGA (${formData.lga})`}>
                  {closestLgaFacilities.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name}{f.addressText ? ` — ${f.addressText}` : ''}
                    </option>
                  ))}
                </optgroup>
              )}

              {stateGeneralFacilities.length > 0 && (
                <optgroup label={`State in general (${formData.state})`}>
                  {stateGeneralFacilities.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name}{f.addressText ? ` — ${f.addressText}` : ''}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <p className="text-xs text-gray-400 mt-1.5">
              Facilities are ordered by proximity to your LGA. Changing this updates your assigned facility.
            </p>
          </div>
        </div>

        {/* Maternal Health */}
        <div className="bg-white rounded-2xl border border-[#E6F4F1] p-6 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <HeartPulse className="text-[#00765d]" size={18} />
            <h2 className="text-base font-semibold text-[#004D40]">Maternal Health</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Current Maternal Status</label>
              <select
                name="maternalStatus"
                value={formData.maternalStatus}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Select status...</option>
                {MATERNAL_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {(formData.maternalStatus === 'Currently Pregnant' ||
              formData.maternalStatus === 'Pregnant and Breastfeeding') && (
              <div>
                <label className={labelClass}>Weeks Pregnant</label>
                <input
                  type="number"
                  name="weeksPregnant"
                  min={1}
                  max={42}
                  value={formData.weeksPregnant}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. 24"
                />
              </div>
            )}
          </div>
        </div>

        {/* Communication Preferences */}
        <div className="bg-white rounded-2xl border border-[#E6F4F1] p-6 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Bell className="text-[#00765d]" size={18} />
            <h2 className="text-base font-semibold text-[#004D40]">
              Health Updates & Preferences
            </h2>
          </div>

          <div>
            <label className={labelClass}>How would you like to receive health updates?</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {COMM_CHANNELS.map((channel) => (
                <label
                  key={channel}
                  className="flex items-center gap-2 text-sm text-gray-700 border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:border-[#00765d] transition-all"
                >
                  <input
                    type="radio"
                    name="preferredChannel"
                    value={channel}
                    checked={formData.preferredChannel === channel}
                    onChange={handleChange}
                    className="accent-[#00765d]"
                  />
                  {channel}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className={labelClass}>What information would you like to receive?</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {HEALTH_TOPICS.map((topic) => (
                <label
                  key={topic}
                  className="flex items-center gap-2 text-sm text-gray-700 border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:border-[#00765d] transition-all"
                >
                  <input
                    type="checkbox"
                    checked={formData.healthTopics.includes(topic)}
                    onChange={() => toggleTopic(topic)}
                    className="w-4 h-4 accent-[#00765d]"
                  />
                  {topic}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Save */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="bg-[#00765d] hover:bg-[#00614d] text-white text-sm font-semibold px-6 py-3 rounded-lg transition-all disabled:opacity-60 flex items-center gap-2"
          >
            {isSaving ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Saving...
              </>
            ) : (
              <>
                <Save size={16} /> Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}