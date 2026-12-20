import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../../assets/mamacare-logo.png';
import axiosClient from '../../api/axiosClient';

const MATERNAL_STATUSES = [
  'Currently Pregnant',
  'Recently given birth',
  'Currently Breastfeeding',
  'Pregnant and Breastfeeding',
];

export default function PatientOnboardingStep2() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const savedStep2 = (() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_onboarding_step2') || '{}');
    } catch {
      return {};
    }
  })();

  const [formData, setFormData] = useState({
    maternalStatus: savedStep2.maternalStatus || '',
    weeksPregnant: savedStep2.weeksPregnant || '',
    hasPriorBirth: savedStep2.hasPriorBirth || false,
    lastBirthDate: savedStep2.lastBirthDate || '',
    firstVisit: savedStep2.firstVisit || '',
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.maternalStatus) return toast.error('Please select your maternal health status.');

    setIsSubmitting(true);
    try {
      const cleaned = {
        maternalStatus: formData.maternalStatus,
        weeksPregnant: formData.weeksPregnant ? Number(formData.weeksPregnant) : null,
        hasPriorBirth: formData.hasPriorBirth,
        lastBirthDate: formData.hasPriorBirth ? formData.lastBirthDate : '',
        firstVisit: formData.firstVisit,
      };

      localStorage.setItem('mamacare_onboarding_step2', JSON.stringify(cleaned));

      const existingAll = (() => {
        try {
          return JSON.parse(localStorage.getItem('mamacare_onboarding_data') || '{}');
        } catch {
          return {};
        }
      })();
      localStorage.setItem('mamacare_onboarding_data', JSON.stringify({ ...existingAll, ...cleaned }));

      await axiosClient
        .patch('/auth/profile', {
          maternalStatus: cleaned.maternalStatus,
        })
        .catch(() => {});

      navigate('/patient/onboarding/step-3');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#007A70]/25 focus:border-[#007A70] transition-all';
  const labelClass = 'block text-sm font-semibold text-gray-800 mb-1.5';

  const showPregnancyFields =
    formData.maternalStatus === 'Currently Pregnant' ||
    formData.maternalStatus === 'Pregnant and Breastfeeding';
  const showPriorBirthFields =
    formData.maternalStatus === 'Recently given birth' ||
    formData.maternalStatus === 'Currently Breastfeeding' ||
    formData.maternalStatus === 'Pregnant and Breastfeeding';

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

            {/* Progress 2 of 3 */}
            <div className="w-full h-2 bg-gray-200 rounded-full mb-6 overflow-hidden">
              <div className="w-2/3 h-full bg-[#007A70] rounded-full" />
            </div>

            <p className="text-xs font-semibold text-gray-700 mb-2">Maternal Health Information</p>

            <form onSubmit={handleNext} className="space-y-4">
              <div className="border border-gray-200 rounded-xl p-5 space-y-4">
                <div>
                  <label className={labelClass}>What is your current status?</label>
                  <select
                    name="maternalStatus"
                    value={formData.maternalStatus}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  >
                    <option value="">Select status...</option>
                    {MATERNAL_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {showPregnancyFields && (
                  <div>
                    <label className={labelClass}>How many weeks pregnant are you?</label>
                    <input
                      name="weeksPregnant"
                      value={formData.weeksPregnant}
                      onChange={handleChange}
                      type="number"
                      min={1}
                      max={42}
                      className={inputClass}
                      placeholder="e.g. 24"
                    />
                  </div>
                )}

                {showPriorBirthFields && (
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        name="hasPriorBirth"
                        checked={formData.hasPriorBirth}
                        onChange={handleChange}
                        className="w-4 h-4 accent-[#007A70]"
                      />
                      I have given birth before
                    </label>

                    {formData.hasPriorBirth && (
                      <div>
                        <label className={labelClass}>Date of last birth</label>
                        <input
                          name="lastBirthDate"
                          value={formData.lastBirthDate}
                          onChange={handleChange}
                          type="date"
                          className={inputClass}
                        />
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className={labelClass}>Is this your first visit to MamaCare+?</label>
                  <div className="flex items-center gap-6 pt-1">
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="radio"
                        name="firstVisit"
                        value="yes"
                        checked={formData.firstVisit === 'yes'}
                        onChange={handleChange}
                        className="accent-[#007A70]"
                      />
                      Yes
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="radio"
                        name="firstVisit"
                        value="no"
                        checked={formData.firstVisit === 'no'}
                        onChange={handleChange}
                        className="accent-[#007A70]"
                      />
                      No
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-center pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto min-w-[160px] bg-[#007A70] hover:bg-[#00665E] text-white font-semibold py-3 px-10 rounded-lg shadow-sm transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Next'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}