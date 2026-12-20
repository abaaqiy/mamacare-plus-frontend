import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Loader2, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';
import { validatePassword } from '../utils/passwordPolicy';

const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
  'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu',
  'FCT - Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina',
  'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo',
  'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];

export default function SignUpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const isPatient = location.pathname.includes('patient');

  const [formData, setFormData] = useState({
    fullName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    status: '',
    state: '',
    city: '',
    facilityId: '',
  });

  const [cities, setCities] = useState<string[]>([]);
  const [isFetchingCities, setIsFetchingCities] = useState(false);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [isFetchingFacilities, setIsFetchingFacilities] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isPatient) {
    return (
      <div className="min-h-screen bg-[#F0F8F6] flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg text-center max-w-md w-full">
          <div className="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={28} />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Registration Disabled</h2>
          <p className="text-sm text-gray-500 mb-6">
            Healthcare workers are onboarded directly by their Facility Administrator.
            Please contact your clinic admin to get your login credentials.
          </p>
          <Link
            to="/login"
            className="w-full block bg-[#007A70] text-white py-2.5 rounded-lg font-semibold hover:bg-[#00665E] transition-colors"
          >
            Return to Login
          </Link>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (!formData.state) { setCities([]); return; }
    const fetchCities = async () => {
      setIsFetchingCities(true);
      try {
        const res = await axiosClient.get(`/facilities/cities?state=${encodeURIComponent(formData.state)}`);
        setCities(res.data.cities || []);
      } catch {
        setCities([]);
      } finally {
        setIsFetchingCities(false);
      }
    };
    fetchCities();
  }, [formData.state]);

  useEffect(() => {
    if (!formData.state) { setFacilities([]); return; }
    const fetchFacilities = async () => {
      setIsFetchingFacilities(true);
      try {
        const params = new URLSearchParams();
        params.set('state', formData.state);
        if (formData.city.trim()) params.set('city', formData.city.trim());
        const res = await axiosClient.get(`/facilities?${params.toString()}`);
        const list = res.data.facilities || [];
        setFacilities(list);
        if (formData.facilityId && !list.some((f: any) => f._id === formData.facilityId)) {
          setFormData((prev) => ({ ...prev, facilityId: '' }));
        }
      } catch {
        setFacilities([]);
      } finally {
        setIsFetchingFacilities(false);
      }
    };
    fetchFacilities();
  }, [formData.state, formData.city]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.status) {
      setError('Please select your status.');
      return;
    }
    if (formData.password && formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!formData.state || !formData.city) {
      setError('Please select your state and city.');
      return;
    }
    if (!formData.facilityId) {
      setError('Please choose a healthcare facility.');
      return;
    }

    if (formData.password) {
      const policyResult = validatePassword(formData.password, {
        email: formData.email,
        fullName: `${formData.fullName} ${formData.lastName}`.trim(),
      });
      if (!policyResult.valid) {
        setError(policyResult.message);
        return;
      }
    }

    setIsLoading(true);
    try {
      const combinedName = `${formData.fullName} ${formData.lastName}`.trim();
      const payload = {
        fullName: combinedName,
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password || 'MamaCare+2026!',
        role: 'MOTHER',
        status: formData.status,
        state: formData.state,
        city: formData.city,
        facilityId: formData.facilityId,
      };

      const res = await axiosClient.post('/auth/register', payload);

      sessionStorage.setItem('otp_email', res.data.email);
      sessionStorage.setItem('otp_purpose', 'SIGNUP');
      sessionStorage.setItem('otp_signup_payload', JSON.stringify(payload));
      sessionStorage.setItem('onboarding_status', formData.status);

      toast.success('Verification code sent! Check your email.');
      navigate('/verify-otp', {
        state: { email: res.data.email, purpose: 'SIGNUP' },
      });
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to create account.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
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

        {/* RIGHT — Form */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
          <div className="max-w-[500px] w-full mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1.5">
              Create your Mamacare+ account.
            </h1>
            <p className="text-sm text-gray-500 mb-6">
              Manage your maternal appointments and stay conected to your care team
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSignUp} className="space-y-4">
              {/* Row 1: Full Name + Last Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">Last Name</label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              {/* Row 2: Email + Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              {/* Row 3: Status */}
              <div className="sm:w-1/2 sm:pr-2">
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className={inputClass}
                  required
                >
                  <option value="">Select status...</option>
                  <option value="PREGNANT">Pregnant</option>
                  <option value="NURSING_MOTHER">Nursing Mother</option>
                </select>
              </div>

              {/* Row 4: State + City */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">State</label>
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value, city: '' })}
                    className={inputClass}
                    required
                  >
                    <option value="">Select state...</option>
                    {NIGERIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">City</label>
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className={inputClass}
                    disabled={!formData.state || isFetchingCities}
                    required
                  >
                    <option value="">
                      {!formData.state
                        ? 'Select state...'
                        : isFetchingCities
                        ? 'Loading...'
                        : cities.length === 0
                        ? 'No cities'
                        : 'Select city...'}
                    </option>
                    {cities.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Facility */}
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">Healthcare Facility</label>
                <select
                  value={formData.facilityId}
                  onChange={(e) => setFormData({ ...formData, facilityId: e.target.value })}
                  className={inputClass}
                  disabled={!formData.state || !formData.city || isFetchingFacilities}
                  required
                >
                  <option value="">
                    {!formData.state
                      ? 'Select a state first...'
                      : !formData.city
                      ? 'Select a city first...'
                      : isFetchingFacilities
                      ? 'Loading facilities...'
                      : facilities.length === 0
                      ? 'No facilities in this location'
                      : 'Choose a facility...'}
                  </option>
                  {facilities.map((f: any) => (
                    <option key={f._id} value={f._id}>
                      {f.name}{f.address?.city ? ` — ${f.address.city}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Password + Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className={`${inputClass} pr-10`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      className={`${inputClass} pr-10`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full sm:w-auto min-w-[150px] bg-[#007A70] hover:bg-[#00665E] text-white font-semibold py-3 px-10 rounded-lg shadow-sm transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Sign up'}
                </button>
              </div>
            </form>

            <p className="mt-10 text-center text-sm text-gray-600">
              Already have a account?{' '}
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