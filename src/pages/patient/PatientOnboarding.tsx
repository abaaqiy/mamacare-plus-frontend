import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../../assets/mamacare-logo.png';
import axiosClient from '../../api/axiosClient';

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

export default function PatientOnboarding() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const savedStep1 = (() => {
    try {
      return JSON.parse(localStorage.getItem('mamacare_onboarding_step1') || '{}');
    } catch {
      return {};
    }
  })();

  const [formData, setFormData] = useState({
    fullName: savedStep1.fullName || '',
    dateOfBirth: savedStep1.dateOfBirth || '',
    phone: savedStep1.phone || '',
    location: savedStep1.location || '',
  });

  const calculatedAge = useMemo(() => calculateAge(formData.dateOfBirth), [formData.dateOfBirth]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim()) return toast.error('Please enter your full name.');
    if (!formData.dateOfBirth) return toast.error('Please enter your date of birth.');
    if (calculatedAge === null) return toast.error('Please enter a valid date of birth.');
    if (!formData.phone.trim()) return toast.error('Please enter your phone number.');

    setIsSubmitting(true);
    try {
      const cleaned = {
        fullName: formData.fullName.trim(),
        dateOfBirth: formData.dateOfBirth,
        age: calculatedAge,
        phone: formData.phone.trim(),
        location: formData.location.trim(),
      };

      localStorage.setItem('mamacare_onboarding_step1', JSON.stringify(cleaned));
      localStorage.setItem('mamacare_onboarding_data', JSON.stringify(cleaned));

      await axiosClient
        .patch('/auth/profile', {
          fullName: cleaned.fullName,
          dateOfBirth: cleaned.dateOfBirth,
          age: cleaned.age,
          phone: cleaned.phone,
          city: cleaned.location || undefined,
        })
        .catch(() => {});

      navigate('/patient/onboarding/step-2');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#007A70]/25 focus:border-[#007A70] transition-all';

  const maxDob = new Date().toISOString().split('T')[0];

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

            {/* Progress 1 of 3 */}
            <div className="w-full h-2 bg-gray-200 rounded-full mb-6 overflow-hidden">
              <div className="w-1/3 h-full bg-[#007A70] rounded-full" />
            </div>

            <p className="text-xs font-semibold text-gray-700 mb-2">Personal Information</p>

            <form onSubmit={handleNext} className="space-y-4">
              <div className="border border-gray-200 rounded-xl p-5 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                    Full name
                  </label>
                  <input
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    type="text"
                    className={inputClass}
                    placeholder="Enter your full name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                    Date of birth
                  </label>
                  <input
                    name="dateOfBirth"
                    value={formData.dateOfBirth}
                    onChange={handleChange}
                    type="date"
                    max={maxDob}
                    className={inputClass}
                    required
                  />
                  {calculatedAge !== null && (
                    <p className="text-xs text-[#00765d] font-medium mt-1.5">
                      Age: {calculatedAge} {calculatedAge === 1 ? 'year' : 'years'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                    Phone number
                  </label>
                  <input
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    type="tel"
                    className={inputClass}
                    placeholder="e.g. 08012345678"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                    Location
                  </label>
                  <input
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    type="text"
                    className={inputClass}
                    placeholder="Enter your location / LGA"
                  />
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