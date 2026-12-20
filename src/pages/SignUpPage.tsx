import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';
import { NIGERIAN_STATES, getLgasForState } from '../data/nigerianLgas';

export default function SignUpPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    status: '',
    state: '',
    lga: '',
    facilityId: '',
    password: '',
    confirmPassword: '',
  });
  const [facilities, setFacilities] = useState<{ _id: string; name: string }[]>([]);
  const [loadingFacilities, setLoadingFacilities] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch facilities dynamically when State/LGA changes
  useEffect(() => {
    if (!formData.lga) {
      setFacilities([]);
      return;
    }
    let cancelled = false;
    setLoadingFacilities(true);

    axiosClient
      .get('/facilities', {
        params: {
          city: formData.lga,
          state: formData.state,
        },
      })
      .then((res) => {
        if (cancelled) return;
        // Handle different possible backend response shapes
        const list = res.data?.facilities || res.data?.data || res.data || [];
        setFacilities(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) setFacilities([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingFacilities(false);
      });

    return () => {
      cancelled = true;
    };
  }, [formData.lga, formData.state]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      // Reset dependent fields when parent changes
      ...(name === 'state' ? { lga: '', facilityId: '' } : {}),
      ...(name === 'lga' ? { facilityId: '' } : {}),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      return toast.error('Please enter your full name.');
    }
    if (!formData.email.trim()) return toast.error('Please enter your email.');
    if (!formData.phone.trim()) return toast.error('Please enter your phone number.');
    if (!formData.status) return toast.error('Please select your status.');
    if (!formData.state || !formData.lga) return toast.error('Please select your state and LGA.');
    if (formData.password !== formData.confirmPassword) {
      return toast.error('Passwords do not match.');
    }

    setIsSubmitting(true);
    try {
      const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim();
      const payload = {
        fullName,
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        password: formData.password,
        role: 'MOTHER',
        status: formData.status,
        state: formData.state,
        city: formData.lga, // Backend model still uses `city` field to store LGA
        facilityId: formData.facilityId || undefined,
      };

      // Save payload for OTP resend & persistence
      sessionStorage.setItem('otp_signup_payload', JSON.stringify(payload));
      sessionStorage.setItem('otp_email', payload.email);
      sessionStorage.setItem('otp_purpose', 'SIGNUP');
      sessionStorage.setItem('onboarding_status', formData.status);

      const res = await axiosClient.post('/auth/register', payload);

      if (res.data?.requiresVerification) {
        toast.success('Verification code sent to your email.');
        navigate('/verify-otp', { state: { email: payload.email } });
      } else {
        toast.success('Account created! Please log in.');
        navigate('/login');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to sign up.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#007A70]/25 focus:border-[#007A70] transition-all disabled:bg-gray-50 disabled:text-gray-400';
  const labelClass = 'block text-sm font-semibold text-gray-800 mb-1.5';
  
  // Get LGA list for the currently selected state
  const lgas = getLgasForState(formData.state);

  return (
    <div className="min-h-screen bg-[#F0F8F6] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] w-full max-w-[1060px] min-h-[640px] grid grid-cols-1 md:grid-cols-[38%_62%] overflow-hidden">

        {/* LEFT — Teal panel with circular logo */}
        <div className="hidden md:flex bg-[#007A70] items-center justify-center p-10 relative overflow-hidden">
          <div className="bg-white rounded-full w-48 h-48 flex items-center justify-center shadow-xl p-4">
            <img src={logo} alt="MamaCare+" className="w-40 h-40 object-contain" />
          </div>
        </div>

        {/* RIGHT — Form */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
          <div className="max-w-[520px] w-full mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1.5">
              Create your Mamacare+ account.
            </h1>
            <p className="text-sm text-gray-500 mb-6">
              Manage your maternal appointments and stay connected to your care team
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Full Name</label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>Last Name</label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              <div className="sm:w-[calc(50%-0.5rem)]">
                <label className={labelClass}>Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select status...</option>
                  <option value="Pregnant">Pregnant</option>
                  <option value="Nursing Mother">Nursing Mother</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>State</label>
                  <select
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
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
                  <label className={labelClass}>LGA</label>
                  <select
                    name="lga"
                    value={formData.lga}
                    onChange={handleChange}
                    className={inputClass}
                    disabled={!formData.state}
                    required
                  >
                    <option value="">
                      {formData.state ? 'Select LGA...' : 'Select state first...'}
                    </option>
                    {lgas.map((lga) => (
                      <option key={lga} value={lga}>{lga}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>Healthcare Facility</label>
                <select
                  name="facilityId"
                  value={formData.facilityId}
                  onChange={handleChange}
                  className={inputClass}
                  disabled={!formData.lga || loadingFacilities}
                >
                  <option value="">
                    {!formData.lga
                      ? 'Select an LGA first...'
                      : loadingFacilities
                        ? 'Loading facilities...'
                        : facilities.length === 0
                          ? 'No facilities in this LGA (optional)'
                          : 'Select facility...'}
                  </option>
                  {facilities.map((f) => (
                    <option key={f._id} value={f._id}>{f.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      className={`${inputClass} pr-10`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className={`${inputClass} pr-10`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    >
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto min-w-[150px] bg-[#007A70] hover:bg-[#00665E] text-white font-semibold py-3 px-10 rounded-lg shadow-sm transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Sign up'}
                </button>
              </div>
            </form>

            <p className="mt-8 text-center text-sm text-gray-600">
              Already have an account?{' '}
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