import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';

export default function SignUpPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const isPatient = location.pathname.includes('patient');
  const roleContext = isPatient ? 'patient' : 'doctor';
  const role = isPatient ? 'MOTHER' : 'HEALTH_WORKER';

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    facilityId: '',
    professionalRole: 'DOCTOR',
  });

  const [facilities, setFacilities] = useState<any[]>([]);
  const [isFetchingFacilities, setIsFetchingFacilities] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Both roles need facilities now — patients (required) and workers (optional auto-onboard)
    const fetchFacilities = async () => {
      setIsFetchingFacilities(true);
      try {
        const res = await axiosClient.get('/facilities');
        const data =
          res.data?.facilities ||
          res.data?.data ||
          (Array.isArray(res.data) ? res.data : []);
        setFacilities(data);
      } catch (err) {
        console.error('Failed to load facilities', err);
        setFacilities([]);
      } finally {
        setIsFetchingFacilities(false);
      }
    };
    fetchFacilities();
  }, []);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // Mothers must pick a facility
    if (isPatient && !formData.facilityId) {
      setError('Please select a healthcare facility.');
      return;
    }

    setIsLoading(true);

    try {
      const payload: any = {
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role,
      };

      // Both roles can send a facility now
      if (formData.facilityId) {
        payload.facilityId = formData.facilityId;
      }

      // Workers who picked a facility must also send their professional role
      if (!isPatient && formData.facilityId) {
        payload.professionalRole = formData.professionalRole;
      }

      const res = await axiosClient.post('/auth/register', payload);

      // Distinct toasts based on whether the worker was auto-onboarded
      if (!isPatient && res.data?.worker) {
        toast.success('Registered and onboarded successfully! Please log in.');
      } else if (!isPatient) {
        toast.success(
          'Account created! An admin will onboard you to a facility shortly.'
        );
      } else {
        toast.success('Account created successfully! Please log in.');
      }

      navigate(`/${roleContext}/login`);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to create account.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mamacare-bg flex items-center justify-center p-4 sm:p-8">
      <div className="flex flex-col lg:flex-row bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] w-full max-w-[1100px] min-h-[700px] overflow-hidden">
        {/* Left Side */}
        <div className="hidden lg:flex lg:w-[45%] bg-gradient-to-br from-mamacare-dark to-[#005548] p-12 flex-col items-center justify-center">
          <div className="bg-white/95 p-8 rounded-full shadow-2xl mb-8">
            <img src={logo} alt="MamaCare+" className="w-32 h-32 object-contain" />
          </div>
          <h2 className="text-white text-4xl font-bold text-center">Join MamaCare+</h2>
        </div>

        {/* Right Side */}
        <div className="w-full lg:w-[55%] p-8 sm:p-12 lg:p-16 flex flex-col justify-center bg-white">
          <div className="mb-8 text-center lg:text-left">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {isPatient ? 'Patient Sign Up' : 'Healthcare Officer Sign Up'}
            </h1>
            <p className="text-gray-500 text-sm">
              {isPatient
                ? 'Create your account to get started.'
                : 'Pick your facility to start seeing patients right away — or leave it blank and an admin will onboard you.'}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSignUp} className="space-y-4">
            <input
              type="text"
              placeholder="Full Name"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
              required
            />
            <input
              type="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
              required
            />
            <input
              type="text"
              placeholder="Phone Number"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
              required
            />

            {/* Facility dropdown — shown for BOTH roles */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {isPatient ? 'Select Healthcare Facility' : 'Facility you work at'}
                {isPatient && <span className="text-red-500"> *</span>}
                {!isPatient && (
                  <span className="text-gray-400 font-normal text-xs ml-1">(optional)</span>
                )}
              </label>
              <select
                value={formData.facilityId}
                onChange={(e) =>
                  setFormData({ ...formData, facilityId: e.target.value })
                }
                className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
                required={isPatient}
                disabled={isFetchingFacilities}
              >
                <option value="">
                  {isFetchingFacilities
                    ? 'Loading facilities...'
                    : 'Choose a clinic or hospital...'}
                </option>
                {!isFetchingFacilities && facilities.length === 0 && (
                  <option disabled>No facilities available. Please try again later.</option>
                )}
                {facilities.map((f: any) => (
                  <option key={f._id} value={f._id}>
                    {f.name} ({f.address?.city || 'Unknown'})
                  </option>
                ))}
              </select>
              {!isPatient && (
                <p className="text-xs text-gray-400 mt-1">
                  Picking a facility auto-onboards you. Leave blank and an admin will onboard you later.
                </p>
              )}
            </div>

            {/* Professional role — only for workers who picked a facility */}
            {!isPatient && formData.facilityId && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Professional Role <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.professionalRole}
                  onChange={(e) =>
                    setFormData({ ...formData, professionalRole: e.target.value })
                  }
                  className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
                  required
                >
                  <option value="DOCTOR">Doctor</option>
                  <option value="NURSE">Nurse</option>
                  <option value="MIDWIFE">Midwife</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            )}

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password (min 8 chars)"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark pr-12"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <input
              type="password"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={(e) =>
                setFormData({ ...formData, confirmPassword: e.target.value })
              }
              className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
              required
            />

            <button
              type="submit"
              disabled={isLoading || isFetchingFacilities}
              className="w-full flex items-center justify-center bg-mamacare-dark hover:bg-mamacare-dark/90 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all mt-4 disabled:opacity-70"
            >
              {isLoading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : isPatient ? (
                'Sign Up as Patient'
              ) : (
                'Sign Up as Doctor'
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link
              to={`/${roleContext}/login`}
              className="font-bold text-mamacare-dark hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}