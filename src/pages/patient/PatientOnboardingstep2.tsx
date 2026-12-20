import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../../assets/mamacare-logo.png';

export default function PatientOnboardingStep2() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    maternalStatus: '',
    weeksPregnant: '',
    expectedDeliveryDate: '',
    hasGivenBirthBefore: false,
    previousBirthDate: '',
    isFirstVisit: '',
  });

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.maternalStatus) return toast.error('Please select your maternal health status.');
    if (formData.maternalStatus === 'Currently Pregnant' && !formData.weeksPregnant) {
      return toast.error('Please enter how many weeks pregnant you are.');
    }
    if (!formData.isFirstVisit) return toast.error('Please indicate if this is your first visit.');

    setIsSubmitting(true);
    try {
      localStorage.setItem('mamacare_onboarding_step2', JSON.stringify(formData));
      navigate('/patient/onboarding/step-3');
    } catch {
      toast.error('Could not save step 2.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#007A70]/25 focus:border-[#007A70] transition-all';

  const showPregnancyFields = formData.maternalStatus === 'Currently Pregnant';
  const showBirthFields =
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

            {/* Progress bar (Step 2 of 3) */}
            <div className="w-full h-2 bg-gray-200 rounded-full mb-6 overflow-hidden">
              <div className="w-2/3 h-full bg-[#007A70] rounded-full" />
            </div>

            <p className="text-xs font-semibold text-gray-700 mb-2">Maternal Health Information</p>

            <form onSubmit={handleNext} className="space-y-4">
              <div className="border border-gray-200 rounded-xl p-5 space-y-4">

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                    What is your current maternal health status
                  </label>
                  <select
                    value={formData.maternalStatus}
                    onChange={(e) => setFormData({ ...formData, maternalStatus: e.target.value })}
                    className={inputClass}
                    required
                  >
                    <option value="">Select status...</option>
                    <option value="Currently Pregnant">Currently Pregnant</option>
                    <option value="Recently given birth">Recently given birth</option>
                    <option value="Currently Breastfeeding">Currently Breastfeeding</option>
                    <option value="Pregnant and Breastfeeding">Pregnant and Breastfeeding</option>
                  </select>
                </div>

                {showPregnancyFields && (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                        How many weeks pregnant are you
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={42}
                        value={formData.weeksPregnant}
                        onChange={(e) => setFormData({ ...formData, weeksPregnant: e.target.value })}
                        className={inputClass}
                        placeholder="e.g. 24"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                        Expected Delivery Date
                      </label>
                      <input
                        type="date"
                        value={formData.expectedDeliveryDate}
                        onChange={(e) => setFormData({ ...formData, expectedDeliveryDate: e.target.value })}
                        className={inputClass}
                        required
                      />
                    </div>
                  </>
                )}

                {showBirthFields && (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                        If recently given birth or currently breastfeeding, have you given birth before?
                      </label>
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={formData.hasGivenBirthBefore}
                          onChange={(e) =>
                            setFormData({ ...formData, hasGivenBirthBefore: e.target.checked })
                          }
                          className="w-4 h-4 accent-[#007A70]"
                        />
                        Have you given birth before?
                      </label>
                    </div>

                    {formData.hasGivenBirthBefore && (
                      <div>
                        <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                          Date of last birth
                        </label>
                        <input
                          type="date"
                          value={formData.previousBirthDate}
                          onChange={(e) =>
                            setFormData({ ...formData, previousBirthDate: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                    )}
                  </>
                )}

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                    Is this your first visit
                  </label>
                  <div className="flex items-center gap-6 mt-2">
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="radio"
                        name="isFirstVisit"
                        value="Yes"
                        checked={formData.isFirstVisit === 'Yes'}
                        onChange={(e) => setFormData({ ...formData, isFirstVisit: e.target.value })}
                        className="accent-[#007A70]"
                      />
                      Yes
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="radio"
                        name="isFirstVisit"
                        value="No"
                        checked={formData.isFirstVisit === 'No'}
                        onChange={(e) => setFormData({ ...formData, isFirstVisit: e.target.value })}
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