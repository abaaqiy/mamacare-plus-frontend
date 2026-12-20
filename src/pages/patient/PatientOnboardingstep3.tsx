import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../../assets/mamacare-logo.png';
import axiosClient from '../../api/axiosClient';

const COMM_CHANNELS = ['SMS', 'Email', 'WhatsApp', 'Phone call'];
const HEALTH_TOPICS = [
  'Pregnancy health tips',
  'Antenatal care',
  'Nutrition and wellness',
  'Breastfeeding guidance',
];

export default function PatientOnboardingStep3() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const savedStep3 = (() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_onboarding_step3') || '{}');
    } catch {
      return {};
    }
  })();

  const [formData, setFormData] = useState({
    preferredFacilityId: savedStep3.preferredFacilityId || '',
    preferredChannel: savedStep3.preferredChannel || '',
    topics: (savedStep3.topics as string[]) || [],
    notifications: savedStep3.notifications ?? true,
  });

  const toggleTopic = (topic: string) => {
    setFormData((prev) => ({
      ...prev,
      topics: prev.topics.includes(topic)
        ? prev.topics.filter((t) => t !== topic)
        : [...prev.topics, topic],
    }));
  };

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.preferredChannel) return toast.error('Please select a communication channel.');
    if (formData.topics.length === 0) return toast.error('Please select at least one health topic.');

    setIsSubmitting(true);
    try {
      localStorage.setItem('mamacare_onboarding_step3', JSON.stringify(formData));

      const step1 = (() => {
        try {
          return JSON.parse(localStorage.getItem('mamacare_onboarding_step1') || '{}');
        } catch {
          return {};
        }
      })();

      const step2 = (() => {
        try {
          return JSON.parse(localStorage.getItem('mamacare_onboarding_step2') || '{}');
        } catch {
          return {};
        }
      })();

      const fullOnboardingProfile = {
        ...step1,
        ...step2,
        preferredFacilityId: formData.preferredFacilityId,
        preferredChannel: formData.preferredChannel,
        healthTopics: formData.topics,
        onboardingComplete: true,
        completedAt: new Date().toISOString(),
      };

      localStorage.setItem('mamacare_onboarding_data', JSON.stringify(fullOnboardingProfile));

      // Save baseline record to local Health Records cache (clinical vitals stay null until doctor attends)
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
        gestationalAge: step2.weeksPregnant ? `${step2.weeksPregnant} weeks` : 'Not yet recorded',
        bloodPressure: null,
        weight: null,
        temperature: null,
        notes:
          'Onboarding health details recorded. Clinical vitals will be updated after your doctor attends to you at an appointment.',
        onboardingDetails: {
          fullName: step1.fullName,
          dateOfBirth: step1.dateOfBirth,
          age: step1.age,
          phone: step1.phone,
          location: step1.location,
          maternalStatus: step2.maternalStatus,
          weeksPregnant: step2.weeksPregnant,
          hasPriorBirth: step2.hasPriorBirth,
          lastBirthDate: step2.lastBirthDate,
          firstVisit: step2.firstVisit,
          preferredChannel: formData.preferredChannel,
          healthTopics: formData.topics,
        },
      };

      const filtered = existingRecords.filter((r: any) => r.source !== 'ONBOARDING');
      localStorage.setItem('mamacare_health_records', JSON.stringify([baselineRecord, ...filtered]));

      // Sync full onboarding profile to backend
      const res = await axiosClient
        .patch('/auth/profile', {
          fullName: step1.fullName || undefined,
          dateOfBirth: step1.dateOfBirth || undefined,
          age: step1.age ?? undefined,
          phone: step1.phone || undefined,
          city: step1.location || undefined,
          maternalStatus: step2.maternalStatus || undefined,
          weeksPregnant: step2.weeksPregnant ?? undefined,
          hasPriorBirth: step2.hasPriorBirth ?? undefined,
          lastBirthDate: step2.lastBirthDate || undefined,
          firstVisit: step2.firstVisit || undefined,
          preferredChannel: formData.preferredChannel,
          healthTopics: formData.topics,
          onboardingComplete: true,
        })
        .catch(() => null);

      // Update cached user so dashboard immediately hides the "finish setup" prompt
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
        ...fullOnboardingProfile,
        onboardingComplete: true,
      };

      localStorage.setItem('mamacare_user', JSON.stringify(updatedUser));
      window.dispatchEvent(new CustomEvent('mamacare:user-updated'));

      toast.success('Onboarding complete! Welcome to your dashboard.');
      navigate('/patient/dashboard', { replace: true });
    } catch {
      toast.error('Could not complete onboarding.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#007A70]/25 focus:border-[#007A70] transition-all';

  return (
    <div className="min-h-screen bg-[#F0F8F6] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] w-full max-w-[1060px] grid grid-cols-1 md:grid-cols-[38%_62%] overflow-hidden">
        {/* Left — Teal panel */}
        <div className="hidden md:flex bg-[#007A70] items-center justify-center p-10">
          <div className="bg-white rounded-full w-48 h-48 flex items-center justify-center shadow-xl p-4">
            <img src={logo} alt="MamaCare+" className="w-40 h-40 object-contain" />
          </div>
        </div>

        {/* Right — Form */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
          <div className="max-w-[500px] w-full mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1.5">
              Mama Care+ - Patient Onboarding
            </h1>
            <p className="text-sm text-gray-500 mb-4">
              Let's get to know you so we can provide the right care and support throughout your motherhood journey.
            </p>

            {/* Progress 3 of 3 = 100% */}
            <div className="w-full h-2 bg-gray-200 rounded-full mb-6 overflow-hidden">
              <div className="w-full h-full bg-[#007A70] rounded-full" />
            </div>

            <p className="text-xs font-semibold text-gray-700 mb-2">Health Preference</p>

            <form onSubmit={handleNext} className="space-y-4">
              <div className="border border-gray-200 rounded-xl p-5 space-y-5">
                <p className="text-sm font-semibold text-gray-800">
                  Tell us about your healthcare preferences
                </p>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                    Which healthcare facility do you prefer
                  </label>
                  <select
                    value={formData.preferredFacilityId}
                    onChange={(e) =>
                      setFormData({ ...formData, preferredFacilityId: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="">Use my assigned facility</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    How would you like to receive health updates?
                  </label>
                  <div className="space-y-2">
                    {COMM_CHANNELS.map((channel) => (
                      <label key={channel} className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="radio"
                          name="preferredChannel"
                          value={channel}
                          checked={formData.preferredChannel === channel}
                          onChange={(e) =>
                            setFormData({ ...formData, preferredChannel: e.target.value })
                          }
                          className="accent-[#007A70]"
                        />
                        {channel}
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    What information would you like to receive
                  </label>
                  <div className="space-y-2">
                    {HEALTH_TOPICS.map((topic) => (
                      <label key={topic} className="flex items-center gap-2 text-sm text-gray-700">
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
              </div>

              <div className="flex justify-center pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto min-w-[160px] bg-[#007A70] hover:bg-[#00665E] text-white font-semibold py-3 px-10 rounded-lg shadow-sm transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Finish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}