import { useState, useMemo } from 'react';
import { X, Loader2, HeartPulse } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../api/axiosClient';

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
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 && age <= 120 ? age : null;
}

type Props = {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
};

export default function OnboardingPromptModal({ open, onClose, onComplete }: Props) {
  const savedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_user') || '{}');
    } catch {
      return {};
    }
  })();

  const savedOnboarding = (() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_onboarding_data') || '{}');
    } catch {
      return {};
    }
  })();

  const [formData, setFormData] = useState({
    fullName: savedOnboarding.fullName || savedUser.fullName || '',
    dateOfBirth: savedOnboarding.dateOfBirth || savedUser.dateOfBirth || '',
    phone: savedOnboarding.phone || savedUser.phone || '',
    location: savedOnboarding.location || savedUser.city || '',
    maternalStatus: savedOnboarding.maternalStatus || savedUser.maternalStatus || '',
    weeksPregnant: savedOnboarding.weeksPregnant || savedUser.weeksPregnant || '',
    preferredChannel: savedOnboarding.preferredChannel || savedUser.preferredChannel || '',
    topics: (savedOnboarding.healthTopics as string[]) || savedUser.healthTopics || [],
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const calculatedAge = useMemo(() => calculateAge(formData.dateOfBirth), [formData.dateOfBirth]);

  if (!open) return null;

  const toggleTopic = (topic: string) => {
    setFormData((prev) => ({
      ...prev,
      topics: prev.topics.includes(topic)
        ? prev.topics.filter((t) => t !== topic)
        : [...prev.topics, topic],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.preferredChannel) {
      return toast.error('Please select how you would like to receive health updates.');
    }
    if (formData.topics.length === 0) {
      return toast.error('Please select at least one health topic.');
    }
    if (formData.dateOfBirth && calculatedAge === null) {
      return toast.error('Please enter a valid date of birth.');
    }

    setIsSubmitting(true);
    try {
      const profilePayload = {
        fullName: formData.fullName.trim() || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        age: calculatedAge ?? undefined,
        phone: formData.phone.trim() || undefined,
        city: formData.location.trim() || undefined,
        maternalStatus: formData.maternalStatus || undefined,
        weeksPregnant: formData.weeksPregnant ? Number(formData.weeksPregnant) : undefined,
        preferredChannel: formData.preferredChannel,
        healthTopics: formData.topics,
        onboardingComplete: true,
      };

      const res = await axiosClient.patch('/auth/profile', profilePayload).catch(() => null);

      const fullOnboarding = {
        fullName: formData.fullName.trim(),
        dateOfBirth: formData.dateOfBirth,
        age: calculatedAge,
        phone: formData.phone.trim(),
        location: formData.location.trim(),
        maternalStatus: formData.maternalStatus,
        weeksPregnant: formData.weeksPregnant ? Number(formData.weeksPregnant) : null,
        preferredChannel: formData.preferredChannel,
        healthTopics: formData.topics,
        onboardingComplete: true,
        completedAt: new Date().toISOString(),
      };

      localStorage.setItem('mamacare_onboarding_data', JSON.stringify(fullOnboarding));
      localStorage.setItem('mamacare_onboarding_step3', JSON.stringify({
        preferredChannel: formData.preferredChannel,
        topics: formData.topics,
      }));

      // Save onboarding baseline into local Health Records cache
      const existingRecords = (() => {
        try {
          const raw = JSON.parse(localStorage.getItem('mamacare_health_records') || '[]');
          return Array.isArray(raw) ? raw : [];
        } catch {
          return [];
        }
      })();

      const baselineRecord = {
        id: `onboarding-${Date.now()}`,
        source: 'ONBOARDING',
        date: new Date().toISOString(),
        recordedBy: 'Patient Onboarding',
        gestationalAge: fullOnboarding.weeksPregnant
          ? `${fullOnboarding.weeksPregnant} weeks`
          : 'Not yet recorded',
        bloodPressure: null,
        weight: null,
        temperature: null,
        notes:
          'Onboarding health details recorded. Clinical vitals will be updated after your doctor attends to you at an appointment.',
        onboardingDetails: fullOnboarding,
      };

      const filtered = existingRecords.filter((r: any) => r.source !== 'ONBOARDING');
      localStorage.setItem('mamacare_health_records', JSON.stringify([baselineRecord, ...filtered]));

      // Update cached user so ProtectedRoute & Dashboard immediately reflect completion
      const cachedUser = (() => {
        try {
          return JSON.parse(localStorage.getItem('mamacare_user') || '{}');
        } catch {
          return {};
        }
      })();

      const updatedUser = {
        ...cachedUser,
        ...(res?.data?.user || {}),
        ...fullOnboarding,
        onboardingComplete: true,
      };

      localStorage.setItem('mamacare_user', JSON.stringify(updatedUser));
      window.dispatchEvent(new CustomEvent('mamacare:user-updated'));

      toast.success('Profile setup complete!');
      onComplete();
      onClose();
    } catch {
      toast.error('Could not save your preferences.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#007A70]/25 focus:border-[#007A70] transition-all';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-700"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <HeartPulse className="text-[#007A70]" size={20} />
          <h2 className="text-lg font-bold text-gray-900">Finish setting up your profile</h2>
        </div>
        <p className="text-xs text-gray-500 mb-5">
          Tell us how you would like to receive health updates and a bit about your maternal care.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Personal details if missing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Full name</label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className={inputClass}
                placeholder="Your full name"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Phone number</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className={inputClass}
                placeholder="08012345678"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Date of birth</label>
              <input
                type="date"
                value={formData.dateOfBirth}
                max={new Date().toISOString().split('T')[0]}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                className={inputClass}
              />
              {calculatedAge !== null && (
                <p className="text-[11px] text-[#00765d] font-medium mt-1">
                  Age: {calculatedAge} {calculatedAge === 1 ? 'year' : 'years'}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Location / LGA</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className={inputClass}
                placeholder="e.g. Owerri Municipal"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Maternal status</label>
              <select
                value={formData.maternalStatus}
                onChange={(e) => setFormData({ ...formData, maternalStatus: e.target.value })}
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
                <label className="block text-xs font-semibold text-gray-700 mb-1">Weeks pregnant</label>
                <input
                  type="number"
                  min={1}
                  max={42}
                  value={formData.weeksPregnant}
                  onChange={(e) => setFormData({ ...formData, weeksPregnant: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. 24"
                />
              </div>
            )}
          </div>

          {/* Communication channel — exact prompt from screenshot */}
          <div className="border border-gray-200 rounded-xl p-4">
            <label className="block text-sm font-semibold text-gray-800 mb-2">
              How would you like to receive health updates?
            </label>
            <div className="space-y-2">
              {COMM_CHANNELS.map((channel) => (
                <label key={channel} className="flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="radio"
                    name="preferredChannel"
                    value={channel}
                    checked={formData.preferredChannel === channel}
                    onChange={(e) => setFormData({ ...formData, preferredChannel: e.target.value })}
                    className="w-4 h-4 accent-[#007A70]"
                  />
                  {channel}
                </label>
              ))}
            </div>
          </div>

          {/* Health topics */}
          <div className="border border-gray-200 rounded-xl p-4">
            <label className="block text-sm font-semibold text-gray-800 mb-2">
              What information would you like to receive?
            </label>
            <div className="space-y-2">
              {HEALTH_TOPICS.map((topic) => (
                <label key={topic} className="flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.topics.includes(topic)}
                    onChange={() => toggleTopic(topic)}
                    className="w-4 h-4 accent-[#007A70]"
                  />
                  {topic}
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold text-gray-600 hover:text-gray-900"
            >
              Later
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#007A70] hover:bg-[#00665E] text-white text-sm font-semibold px-6 py-2.5 rounded-lg transition-all disabled:opacity-60 flex items-center gap-2"
            >
              {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : 'Save & Finish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}