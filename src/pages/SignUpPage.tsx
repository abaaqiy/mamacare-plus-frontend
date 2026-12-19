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
    phone: '',
    password: '',
    confirmPassword: '',
    state: '',
    city: '',
  });

  const [citySuggestions, setCitySuggestions] = useState<string[]>([]);
  const [isFetchingCities, setIsFetchingCities] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Block worker self-registration — workers must be onboarded by a Facility Admin
  if (!isPatient) {
    return (
      <div className="min-h-screen bg-[#F4F7F6] flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-lg text-center max-w-md w-full">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Registration Disabled</h2>
          <p className="text-gray-500 mb-6">
            Healthcare workers are now onboarded directly by their Facility Administrator.
            Please contact your clinic admin to get your login credentials.
          </p>
          <Link
            to="/"
            className="w-full block bg-[#00765d] text-white py-3 rounded-xl font-bold hover:bg-[#00654f]"
          >
            Return to Login
          </Link>
        </div>
      </div>
    );
  }

  // Fetch city suggestions based on chosen state
  useEffect(() => {
    if (!formData.state) {
      setCitySuggestions([]);
      return;
    }
    const fetchCities = async () => {
      setIsFetchingCities(true);
      try {
        const res = await axiosClient.get(`/facilities?state=${encodeURIComponent(formData.state)}`);
        const facilities = res.data.facilities || [];
        const cities = Array.from(
          new Set(facilities.map((f: any) => f.address?.city).filter(Boolean))
        ).sort();
        setCitySuggestions(cities as string[]);
      } catch {
        setCitySuggestions([]);
      } finally {
        setIsFetchingCities(false);
      }
    };
    fetchCities();
  }, [formData.state]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!formData.state || !formData.city) {
      setError('Please provide your state and city.');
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
    <div className="min-h-screen bg-[#F4F7F6] flex items-center justify-center p-4 sm:p-8">
      <div className="bg-white rounded-lg shadow-[0_8px_30px_rgba(0,0,0,0.08)] w-full max-w-[1100px] min-h-[640px] grid grid-cols-1 md:grid-cols-[42%_58%] overflow-hidden">

        {/* LEFT — teal branding panel */}
        <div className="hidden md:flex bg-[#006D5B] items-center justify-center p-10">
          <div className="bg-white rounded-full w-52 h-52 flex items-center justify-center shadow-lg">
            <img src={logo} alt="MamaCare+" className="w-40 h-40 object-contain" />
          </div>
        </div>

        {/* RIGHT — form */}
        <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
          <div className="max-w-md w-full mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
              Hello Sign up!
            </h1>
            <p className="text-sm text-gray-500 mb-6">
              Enter your email and password
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-md">{error}</div>
            )}

            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#006D5B] focus:border-[#006D5B] text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#006D5B] focus:border-[#006D5B] text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#006D5B] focus:border-[#006D5B] text-sm pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#006D5B] focus:border-[#006D5B] text-sm pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Location — required for facility booking filter */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                    State
                  </label>
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value, city: '' })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#006D5B] focus:border-[#006D5B] text-sm"
                    required
                  >
                    <option value="">Select state...</option>
                    {NIGERIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    placeholder={isFetchingCities ? 'Loading...' : 'e.g. Ikeja'}
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    list="city-suggestions"
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#006D5B] focus:border-[#006D5B] text-sm"
                    required
                  />
                  <datalist id="city-suggestions">
                    {citySuggestions.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="bg-[#00765d] hover:bg-[#00654f] text-white font-semibold py-2.5 px-10 rounded-md shadow-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
              >
                {isLoading ? <Loader2 className="animate-spin" size={16} /> : 'Sign up'}
              </button>
            </form>

            <p className="mt-8 text-center text-sm text-gray-700">
              Already have a account?{' '}
              <Link to="/" className="font-semibold text-[#2F6690] hover:underline">
                Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}