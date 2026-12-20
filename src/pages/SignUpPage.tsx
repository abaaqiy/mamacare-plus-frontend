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
    email: '',
    password: '',
    confirmPassword: '',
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
      <div className="min-h-screen bg-[#F4F7F6] flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg text-center max-w-md w-full">
          <div className="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={28} />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Registration Disabled</h2>
          <p className="text-sm text-gray-500 mb-6">
            Healthcare workers are now onboarded directly by their Facility Administrator.
            Please contact your clinic admin to get your login credentials.
          </p>
          <Link
            to="/login"
            className="w-full block bg-[#00765d] text-white py-2.5 rounded-lg font-semibold hover:bg-[#00654f] transition-colors"
          >
            Return to Login
          </Link>
        </div>
      </div>
    );
  }

  // Fetch cities when state changes
  useEffect(() => {
    if (!formData.state) {
      setCities([]);
      return;
    }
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

  // Fetch facilities when state + city change
  useEffect(() => {
    if (!formData.state) {
      setFacilities([]);
      return;
    }
    const fetchFacilities = async () => {
      setIsFetchingFacilities(true);
      try {
        const params = new URLSearchParams();
        params.set('state', formData.state);
        if (formData.city.trim()) params.set('city', formData.city.trim());
        const res = await axiosClient.get(`/facilities?${params.toString()}`);
        const list = res.data.facilities || [];
        setFacilities(list);
        // Clear stale facility selection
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

    if (formData.password !== formData.confirmPassword) {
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

    const policyResult = validatePassword(formData.password, {
      email: formData.email,
      fullName: formData.fullName,
    });
    if (!policyResult.valid) {
      setError(policyResult.message);
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        fullName: formData.fullName,
        email: formData.email.trim(),
        password: formData.password,
        role: 'MOTHER',
        state: formData.state,
        city: formData.city,
        facilityId: formData.facilityId,
      };

      const res = await axiosClient.post('/auth/register', payload);

      sessionStorage.setItem('otp_email', res.data.email);
      sessionStorage.setItem('otp_purpose', 'SIGNUP');
      sessionStorage.setItem('otp_signup_payload', JSON.stringify(payload));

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

  return (
    <div className="min-h-screen bg-[#F4F7F6] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)] w-full max-w-[1000px] grid grid-cols-1 md:grid-cols-[40%_60%] overflow-hidden">

        {/* LEFT — teal panel */}
        <div className="hidden md:flex bg-[#006D5B] items-center justify-center p-10 relative overflow-hidden">
          <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-white/5" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-white/5" />
          <div className="relative bg-white rounded-full w-48 h-48 flex items-center justify-center shadow-2xl">
            <img src={logo} alt="MamaCare+" className="w-36 h-36 object-contain" />
          </div>
        </div>

        {/* RIGHT — form */}
        <div className="flex flex-col justify-center p-8 sm:p-10 lg:p-12">
          <div className="max-w-md w-full mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1.5">Hello Sign up!</h1>
            <p className="text-sm text-gray-500 mb-6">Enter your details to create your account</p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full name</label>
                <input
                  type="text"
                  placeholder="Jane Doe"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d] transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email</label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d] transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d] transition-all pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Confirm password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d] transition-all pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* State → City (dropdown) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">State</label>
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value, city: '' })}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d] transition-all"
                    required
                  >
                    <option value="">Select state...</option>
                    {NIGERIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">City</label>
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d] transition-all"
                    disabled={!formData.state || isFetchingCities}
                    required
                  >
                    <option value="">
                      {!formData.state
                        ? 'Select a state first...'
                        : isFetchingCities
                        ? 'Loading cities...'
                        : cities.length === 0
                        ? 'No cities available'
                        : 'Select city...'}
                    </option>
                    {cities.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Facility — auto-assigned on signup */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Healthcare facility</label>
                <select
                  value={formData.facilityId}
                  onChange={(e) => setFormData({ ...formData, facilityId: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d] transition-all"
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
                      {f.name}
                      {f.address?.city ? ` — ${f.address.city}` : ''}
                    </option>
                  ))}
                </select>
                {formData.state && formData.city && !isFetchingFacilities && facilities.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">
                    No facilities match your location yet. Try another city, or ask the Admin to create one.
                  </p>
                )}
                {facilities.length > 0 && (
                  <p className="text-xs text-gray-400 mt-1">
                    You'll be registered under this facility. The Admin can change it later.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full md:w-auto bg-[#00765d] hover:bg-[#00654f] text-white font-semibold py-3 px-10 rounded-lg shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
              >
                {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Sign up'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#2F6690] hover:underline">Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}