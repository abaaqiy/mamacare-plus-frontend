import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';
import { connectSocket } from '../api/socket';

export default function LoginPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('mamacare_saved_email');
    if (saved) {
      setFormData((f) => ({ ...f, email: saved }));
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await axiosClient.post('/auth/login', formData);
      const { token, user } = res.data;

      localStorage.setItem('mamacare_token', token);
      localStorage.setItem('mamacare_user', JSON.stringify(user));

      if (rememberMe) {
        localStorage.setItem('mamacare_saved_email', formData.email);
      } else {
        localStorage.removeItem('mamacare_saved_email');
      }

      connectSocket();
      toast.success(`Welcome back, ${user.fullName.split(' ')[0]}!`);

      switch (user.role) {
        case 'MOTHER':
          navigate(user.onboardingComplete ? '/patient/dashboard' : '/patient/onboarding');
          break;
        case 'HEALTH_WORKER': navigate('/doctor/dashboard'); break;
        case 'FACILITY_ADMIN': navigate('/facility'); break;
        case 'ADMIN': navigate('/admin'); break;
        default: navigate('/');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F8F6] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] w-full max-w-[1060px] min-h-[620px] grid grid-cols-1 md:grid-cols-[42%_58%] overflow-hidden">
        
        {/* LEFT — Teal panel with circular logo */}
        <div className="hidden md:flex bg-[#007A70] items-center justify-center p-10 relative overflow-hidden">
          <div className="bg-white rounded-full w-48 h-48 flex items-center justify-center shadow-xl p-4">
            <img src={logo} alt="MamaCare+" className="w-40 h-40 object-contain" />
          </div>
        </div>

        {/* RIGHT — Form */}
        <div className="flex flex-col justify-center p-8 sm:p-12 lg:px-16">
          <div className="max-w-[420px] w-full mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
              Login to your account
            </h1>
            <p className="text-sm text-gray-500 mb-8 leading-relaxed">
              Login to access your healthcare dashboard, Explore appointments, manage tasks and overseas patient records with ease
            </p>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  placeholder=""
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#007A70]/25 focus:border-[#007A70] transition-all"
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
                    placeholder=""
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#007A70]/25 focus:border-[#007A70] transition-all pr-11"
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

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 accent-[#007A70] rounded border-gray-300 cursor-pointer"
                  />
                  <span className="text-sm text-gray-700">Remember Me</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-[#007A70] hover:underline"
                >
                  Forgot your password?
                </Link>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full sm:w-auto min-w-[150px] bg-[#007A70] hover:bg-[#00665E] text-white font-semibold py-3 px-10 rounded-lg shadow-sm transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Login'}
                </button>
              </div>
            </form>

            <p className="mt-14 text-center text-sm text-gray-600">
              Don't have an account yet?{' '}
              <Link to="/patient/signup" className="font-semibold text-[#007A70] hover:underline">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}