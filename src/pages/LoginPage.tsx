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
          navigate('/patient/dashboard');
          break;
        case 'HEALTH_WORKER':
          navigate('/doctor/dashboard');
          break;
        case 'FACILITY_ADMIN':
          navigate('/facility');
          break;
        case 'ADMIN':
          navigate('/admin');
          break;
        default:
          navigate('/');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)] w-full max-w-[1000px] min-h-[600px] grid grid-cols-1 md:grid-cols-[40%_60%] overflow-hidden">

        {/* LEFT — teal branding panel */}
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
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1.5">
              Login to your account
            </h1>
            <p className="text-sm text-gray-500 mb-7 leading-relaxed">
              Login to access your healthcare dashboard. Explore appointments,
              manage tasks and oversee patient records with ease.
            </p>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Email
                </label>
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
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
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

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 accent-[#00765d] cursor-pointer rounded"
                  />
                  <span className="text-sm text-gray-700">Remember Me</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-[#2F6690] hover:underline"
                >
                  Forgot your password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full md:w-auto bg-[#00765d] hover:bg-[#00654f] text-white font-semibold py-3 px-10 rounded-lg shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
              >
                {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Login'}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-gray-600">
              Don't have an account yet?{' '}
              <Link to="/patient/signup" className="font-semibold text-[#2F6690] hover:underline">
                Sign up
              </Link>
            </p>

            <p className="mt-4 text-center text-xs text-gray-400 leading-relaxed">
              Healthcare workers and admins should contact their facility administrator or
              MamaCare+ support for login credentials.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}