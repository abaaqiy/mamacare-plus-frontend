import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';
import { connectSocket } from '../api/socket';

export default function LoginPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await axiosClient.post('/auth/login', formData);

      // New flow: login sends an OTP instead of a token
      if (res.data.requiresVerification) {
        sessionStorage.setItem('otp_email', res.data.email);
        sessionStorage.setItem('otp_purpose', 'LOGIN');
        toast.success('A 6-digit login code has been sent to your email.');
        navigate('/verify-otp', {
          state: { email: res.data.email, purpose: 'LOGIN' },
        });
        return;
      }

      // Defensive fallback: if backend ever returns token directly
      const { token, user } = res.data;
      localStorage.setItem('mamacare_token', token);
      localStorage.setItem('mamacare_user', JSON.stringify(user));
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
    <div className="min-h-screen bg-mamacare-bg flex items-center justify-center p-4 sm:p-8">
      <div className="flex flex-col lg:flex-row bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] w-full max-w-[1000px] overflow-hidden">
        {/* Left branding */}
        <div className="hidden lg:flex lg:w-[45%] bg-gradient-to-br from-mamacare-dark to-[#005548] p-12 flex-col items-center justify-center">
          <div className="bg-white/95 p-8 rounded-full shadow-2xl mb-8">
            <img src={logo} alt="MamaCare+" className="w-32 h-32 object-contain" />
          </div>
          <h2 className="text-white text-4xl font-bold text-center">MamaCare+</h2>
          <p className="text-white/80 text-center mt-4">
            Connecting mothers with trusted healthcare professionals.
          </p>
        </div>

        {/* Right form */}
        <div className="w-full lg:w-[55%] p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome Back</h1>
            <p className="text-gray-500 text-sm">Please enter your details to sign in.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                placeholder="name@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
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
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center bg-mamacare-dark hover:bg-mamacare-dark/90 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all mt-6 disabled:opacity-70"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Sign In'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-600">
            New patient?{' '}
            <Link to="/patient/signup" className="font-bold text-mamacare-dark hover:underline">
              Create an account here
            </Link>
          </p>

          <p className="mt-2 text-center text-xs text-gray-400">
            Healthcare workers and admins should contact their facility administrator or MamaCare+ support for login credentials.
          </p>
        </div>
      </div>
    </div>
  );
}