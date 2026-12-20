import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../../assets/mamacare-logo.png';
import axiosClient from '../../api/axiosClient';

export default function PatientOnboarding() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    age: '',
    phone: '',
    location: '',
  });

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.age || !formData.phone || !formData.location) {
      return toast.error('Please fill in all fields.');
    }

    setIsSubmitting(true);
    try {
      // Persist locally so step 2+ can use it even if backend endpoint differs
      localStorage.setItem(
        'mamacare_onboarding_step1',
        JSON.stringify(formData)
      );

      // Attempt to sync phone/name/location with your existing profile endpoint
      await axiosClient.patch('/auth/profile', {
        fullName: formData.fullName,
        phone: formData.phone,
      }).catch(() => {
        // Non-blocking: if profile patch fails, still allow onboarding step 1 -> 2
      });

      toast.success('Personal information saved.');
      // Route to next step — adjust if you have a dedicated route
      navigate('/patient/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not save information.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#007A70]/25 focus:border-[#007A70] transition-all';

  return (
    <div className="min-h-screen bg-[#F0F8F6] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] w-full max-w-[1060px] grid grid-cols-1 md:grid-cols-[38%_62%] overflow-hidden">

        {/* LEFT — Teal panel */}
        <div className="hidden md:flex bg-[#007A70] items-center justify-center p-10 relative overflow-hidden">
          <div className="bg-white rounded-full w-48 h-48 flex items-center justify-center shadow-xl p-4">
            <img src={logo} alt="MamaCare+" className="w-40 h-40 object-contain" />
          </div>
        </div>

        {/* RIGHT — Onboarding Form */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
          <div className="max-w-[500px] w-full mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1.5">
              Mama Care+ - Patient Onboarding
            </h1>
            <p className="text-sm text-gray-500 mb-4">
              Let's get to know you so we can provide the right care and support throughout your motherhood journey.
            </p>

            {/* Progress bar */}
            <div className="w-full h-2 bg-gray-200 rounded-full mb-6 overflow-hidden">
              <div className="w-1/3 h-full bg-[#007A70] rounded-full" />
            </div>

            <p className="text-xs font-semibold text-gray-700 mb-2">Personal Information</p>

            <form onSubmit={handleNext} className="space-y-4">
              <div className="border border-gray-200 rounded-xl p-5 space-y-4">
                <p className="text-xs font-semibold text-gray-500">Personal details</p>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">Full name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">Age</label>
                  <input
                    type="number"
                    min="12"
                    max="60"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">Phone number</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className={inputClass}
                    required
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

            <p className="mt-8 text-center text-sm text-gray-500">
              Already completed onboarding?{' '}
              <Link to="/login" className="font-semibold text-[#007A70] hover:underline">
                Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}