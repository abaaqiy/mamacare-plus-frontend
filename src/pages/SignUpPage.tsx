import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert, Mail, Phone } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';
import PasswordInput from '../components/PasswordInput';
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
  const [channel, setChannel] = useState<'EMAIL' | 'PHONE'>('EMAIL');

  const [citySuggestions, setCitySuggestions] = useState<string[]>([]);
  const [isFetchingCities, setIsFetchingCities] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isPatient) {
    return (
      <div className="min-h-screen bg-mamacare-bg flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-lg text-center max-w-md w-full">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Registration Disabled</h2>
          <p className="text-gray-500 mb-6">
            Healthcare workers are now onboarded directly by their Facility Administrator.
            Please contact your clinic admin to get your login credentials.
          </p>
          <Link to="/" className="w-full block bg-mamacare-dark text-white py-3 rounded-xl font-bold hover:bg-mamacare-dark/90">
            Return to Login
          </Link>
        </div>
      </div>
    );
  }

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

    if (!formData.email.trim() || !formData.phone.trim()) {
      setError('Please provide both email and phone number.');
      return;
    }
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
        phone: formData.phone.trim(),
        password: formData.password,
        role: 'MOTHER',
        state: formData.state,
        city: formData.city,
        channel,
      };

      const res = await axiosClient.post('/auth/register', payload);

      sessionStorage.setItem('otp_email', res.data.email);
      sessionStorage.setItem('otp_phone', res.data.phone);
      sessionStorage.setItem('otp_purpose', 'SIGNUP');
      sessionStorage.setItem('otp_channel', res.data.channel);
      sessionStorage.setItem('otp_signup_payload', JSON.stringify(payload));

      toast.success(
        res.data.channel === 'EMAIL'
          ? 'Verification code sent to your email.'
          : 'Verification code sent to your phone.'
      );

      navigate('/verify-otp', {
        state: {
          email: res.data.email,
          phone: res.data.phone,
          channel: res.data.channel,
          purpose: 'SIGNUP',
        },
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
    <div className="min-h-screen bg-mamacare-bg flex items-center justify-center p-4 sm:p-8">
      <div className="flex flex-col lg:flex-row bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] w-full max-w-[1000px] overflow-hidden">
        <div className="hidden lg:flex lg:w-[45%] bg-gradient-to-br from-mamacare-dark to-[#005548] p-12 flex-col items-center justify-center">
          <div className="bg-white/95 p-8 rounded-full shadow-2xl mb-8">
            <img src={logo} alt="MamaCare+" className="w-32 h-32 object-contain" />
          </div>
          <h2 className="text-white text-3xl font-bold text-center">Join MamaCare+</h2>
        </div>

        <div className="w-full lg:w-[55%] p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Account</h1>
            <p className="text-gray-500 text-sm">
              Register as a patient to book appointments near you.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg">{error}</div>
          )}

          <form onSubmit={handleSignUp} className="space-y-4">
            <input
              type="text"
              placeholder="Full Name"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl"
              required
            />
            <input
              type="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl"
              required
            />
            <input
              type="tel"
              placeholder="Phone Number"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl"
              required
            />

            {/* Verification channel choice */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">
                How would you like to receive your verification code? *
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setChannel('EMAIL')}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl font-medium text-sm border-2 transition-all ${
                    channel === 'EMAIL'
                      ? 'border-mamacare-dark bg-mamacare-dark/5 text-mamacare-dark'
                      : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  <Mail size={16} /> Email
                </button>
                <button
                  type="button"
                  onClick={() => setChannel('PHONE')}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl font-medium text-sm border-2 transition-all ${
                    channel === 'PHONE'
                      ? 'border-mamacare-dark bg-mamacare-dark/5 text-mamacare-dark'
                      : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  <Phone size={16} /> Phone (SMS)
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                We'll send a 6-digit code to the option you choose.
              </p>
            </div>

            {/* Location */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">State *</label>
                <select
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value, city: '' })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl"
                  required
                >
                  <option value="">Select state...</option>
                  {NIGERIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">City *</label>
                <input
                  type="text"
                  placeholder={isFetchingCities ? 'Loading...' : 'e.g. Ikeja'}
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  list="city-suggestions"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl"
                  required
                />
                <datalist id="city-suggestions">
                  {citySuggestions.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>
            <p className="text-xs text-gray-400 -mt-2">
              We use this to show you healthcare facilities near you when you book.
            </p>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Password *</label>
              <PasswordInput
                value={formData.password}
                onChange={(v) => setFormData({ ...formData, password: v })}
                context={{ email: formData.email, fullName: formData.fullName }}
                placeholder="Password"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Confirm Password *</label>
              <input
                type="password"
                placeholder="Confirm password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-mamacare-dark text-white font-bold py-3.5 rounded-xl shadow-lg mt-4 disabled:opacity-70 flex items-center justify-center"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Sign Up'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/" className="font-bold text-mamacare-dark hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}