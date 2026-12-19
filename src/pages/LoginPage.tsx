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

  // Restore saved email if "Remember Me" was previously used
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

      // Remember Me: persist the email only (not the password) for next visit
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
              Login to your account
            </h1>
            <p className="text-sm text-gray-500 mb-8 leading-relaxed">
              Login to access your healthcare dashboard, Explore appointments, manage tasks and oversee patient records with ease
            </p>

            <form onSubmit={handleLogin} className="space-y-5">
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

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 accent-[#006D5B] cursor-pointer"
                  />
                  <span className="text-sm text-gray-700">Remember Me</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm text-[#2F6690] hover:underline"
                >
                  Forgot your password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="bg-[#00765d] hover:bg-[#00654f] text-white font-semibold py-2.5 px-10 rounded-md shadow-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {isLoading ? <Loader2 className="animate-spin" size={16} /> : 'Login'}
              </button>
            </form>

            <p className="mt-8 text-center text-sm text-gray-700">
              Don't have an account yet?{' '}
              <Link to="/patient/signup" className="font-semibold text-[#2F6690] hover:underline">
                Sign up
              </Link>
            </p>

            <p className="mt-4 text-center text-xs text-gray-400">
              Healthcare workers and admins should contact their facility administrator or MamaCare+ support for login credentials.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}