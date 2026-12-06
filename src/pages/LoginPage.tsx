import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { loginUser } from '../api/auth';
import logo from '../assets/mamacare-logo.png';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const data = await loginUser({ email, password });
      
      // 1. Block Mothers from the Web Dashboard
      if (data.user.role === 'MOTHER') {
        setError('Mothers must use the WhatsApp service, not this web dashboard.');
        setIsLoading(false);
        return;
      }

      // 2. Save token and user data
      localStorage.setItem('mamacare_token', data.token);
      localStorage.setItem('mamacare_user', JSON.stringify(data.user));
      
      // 3. Redirect based on role
      if (data.user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/overview');
      }
      
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid email or password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLogin = (provider: 'Google' | 'Apple') => {
    // In production, this would redirect to the OAuth provider
    // window.location.href = `http://localhost:5000/api/v1/auth/${provider.toLowerCase()}`;
    alert(`Connecting to ${provider}... (Backend OAuth integration required for this to work).`);
  };

  return (
    <div className="min-h-screen bg-mamacare-bg flex items-center justify-center p-4 sm:p-8">
      {/* Main Card */}
      <div className="flex flex-col lg:flex-row bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] w-full max-w-[1100px] min-h-[650px] overflow-hidden">
        
        {/* Left Side - Brand Panel */}
        <div className="hidden lg:flex lg:w-[45%] bg-gradient-to-br from-mamacare-dark to-[#005548] p-12 flex-col items-center justify-center relative overflow-hidden">
          {/* Decorative Background Elements */}
          <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-80 h-80 bg-mamacare-light/20 rounded-full blur-3xl"></div>
          
          {/* Logo */}
          <div className="relative z-10 bg-white/95 backdrop-blur-sm p-8 rounded-full shadow-2xl mb-8 transform hover:scale-105 transition-transform duration-500">
            <img src={logo} alt="MamaCare+" className="w-32 h-32 object-contain" />
          </div>
          
          <h2 className="relative z-10 text-white text-4xl font-bold tracking-tight mb-4 text-center">
            MamaCare+
          </h2>
          <p className="relative z-10 text-mamacare-bg/80 text-center text-sm font-medium max-w-xs leading-relaxed">
            Empowering healthcare professionals to provide seamless maternal care.
          </p>
        </div>

        {/* Right Side - Form Panel */}
        <div className="w-full lg:w-[55%] p-8 sm:p-12 lg:p-16 flex flex-col justify-center bg-white">
          
          {/* Mobile Logo */}
          <div className="lg:hidden flex justify-center mb-8">
            <img src={logo} alt="MamaCare+" className="h-16 object-contain" />
          </div>

          <div className="mb-10 text-center lg:text-left">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">Welcome back</h1>
            <p className="text-gray-500 text-sm">
              Please enter your details to access your dashboard.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-md text-sm animate-pulse">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            {/* Email Field */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-mamacare-dark focus:bg-white transition-all duration-200"
                placeholder="doctor@mamacare.com"
                required 
              />
            </div>
            
            {/* Password Field */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-mamacare-dark focus:bg-white transition-all duration-200 pr-12"
                  placeholder="••••••••"
                  required 
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-mamacare-dark transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-mamacare-dark border-gray-300 rounded focus:ring-mamacare-dark cursor-pointer"
                />
                <span className="text-sm font-medium text-gray-600 group-hover:text-gray-900 transition-colors">
                  Remember me
                </span>
              </label>
              <a href="#" className="text-sm font-semibold text-mamacare-dark hover:text-mamacare-light transition-colors">
                Forgot password?
              </a>
            </div>

            {/* Login Button */}
            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-mamacare-dark hover:bg-mamacare-dark/90 disabled:opacity-70 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-mamacare-dark/30 transition-all duration-200 transform hover:-translate-y-0.5"
            >
              {isLoading ? 'Authenticating...' : 'Log In'}
            </button>
          </form>

          {/* Social Login & Sign Up */}
          <div className="mt-10">
            <div className="relative flex items-center justify-center mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <span className="relative bg-white px-4 text-xs font-semibold text-gray-400 uppercase tracking-widest">
                Or continue with
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                type="button"
                onClick={() => handleSocialLogin('Google')}
                className="flex-1 flex items-center justify-center gap-3 py-3 px-4 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors focus:ring-2 focus:ring-gray-200"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span className="text-sm font-medium text-gray-700">Google</span>
              </button>
              
              <button 
                type="button"
                onClick={() => handleSocialLogin('Apple')}
                className="flex-1 flex items-center justify-center gap-3 py-3 px-4 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors focus:ring-2 focus:ring-gray-200"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.19 2.31-.88 3.5-.8 1.58.15 2.73.85 3.36 2.08-3.23 1.88-2.52 5.92.46 7.12-.77 1.97-1.84 3.83-3.4 5.77zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                </svg>
                <span className="text-sm font-medium text-gray-700">Apple</span>
              </button>
            </div>

            <p className="mt-8 text-center text-sm text-gray-600">
              Don't have an account? <Link to="/signup" className="font-bold text-mamacare-dark hover:underline">Sign up</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}