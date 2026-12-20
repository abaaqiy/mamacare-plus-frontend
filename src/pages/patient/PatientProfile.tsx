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

  const [formData, setFormData] = useState({
    fullName: cachedUser.fullName || onboarding.fullName || '',
    phone: cachedUser.phone || onboarding.phone || '',
    dateOfBirth: cachedUser.dateOfBirth || onboarding.dateOfBirth || '',
    state: cachedUser.state || '',
    lga: cachedUser.lga || cachedUser.city || onboarding.location || '',
    facilityId:
      typeof cachedUser.facility === 'object' && cachedUser.facility?._id
        ? cachedUser.facility._id
        : cachedUser.facility || '',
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

  const [facilities, setFacilities] = useState<{ _id: string; name: string; address?: string }[]>([]);
  const [loadingFacilities, setLoadingFacilities] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Hydrate from backend on mount
  useEffect(() => {
    axiosClient
      .get('/auth/me')
      .then((res) => {
        const user = res.data?.user;
        if (!user) return;
        localStorage.setItem('mamacare_user', JSON.stringify(user));
        setFormData((prev) => ({
          ...prev,
          fullName: user.fullName || prev.fullName,
          phone: user.phone || prev.phone,
          dateOfBirth: user.dateOfBirth || prev.dateOfBirth,
          state: user.state || prev.state,
          lga: user.city || prev.lga,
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

  // Fetch facilities when state/LGA changes
  useEffect(() => {
    if (!formData.lga && !formData.state) {
      setFacilities([]);
      return;
    }
    let cancelled = false;
    setLoadingFacilities(true);
    axiosClient
      .get('/facilities', {
        params: {
          ...(formData.lga ? { city: formData.lga } : {}),
          ...(formData.state ? { state: formData.state } : {}),
        },
      })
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
  }, [formData.state, formData.lga]);

  const calculatedAge = useMemo(() => calculateAge(formData.dateOfBirth), [formData.dateOfBirth]);
  const lgas = getLgasForState(formData.state);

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
                {NIGERIAN_STATES.map((s) => (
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
                  {lgas.map((lga) => (
                    <option key={lga} value={lga}>{lga}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Facility Assignment — Editable by Patient */}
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
                  : facilities.length === 0
                    ? 'No facilities found for your location'
                    : 'Select facility...'}
              </option>
              {facilities.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.name}{f.address ? ` — ${f.address}` : ''}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-400 mt-1.5">
              This facility was auto-assigned during sign-up. You can change it here or an admin can reassign it.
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