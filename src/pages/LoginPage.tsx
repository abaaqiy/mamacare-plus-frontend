import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { loginUser } from '../api/auth';
import logo from '../assets/mamacare-logo.png';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const navigate = useNavigate();
  const location = useLocation();

  // Determine role from URL (e.g., /patient/login -> 'patient')
  let roleContext = 'doctor'; // default
  if (location.pathname.includes('patient')) roleContext = 'patient';
  if (location.pathname.includes('admin')) roleContext = 'admin';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const data = await loginUser({ email, password });
      
      // 1. Verify the user is logging in from the correct portal
      if (roleContext === 'patient' && data.user.role !== 'MOTHER') {
        throw new Error('Please use the Doctor or Admin portal to log in.');
      }
      if (roleContext === 'doctor' && data.user.role !== 'HEALTH_WORKER') {
        throw new Error('Please use the Patient portal to log in.');
      }
      if (roleContext === 'admin' && data.user.role !== 'ADMIN') {
        throw new Error('Unauthorized. You are not an Admin.');
      }

      localStorage.setItem('mamacare_token', data.token);
      localStorage.setItem('mamacare_user', JSON.stringify(data.user));
      
      // 2. Redirect to the correct dashboard
      if (data.user.role === 'MOTHER') navigate('/patient/dashboard');
      if (data.user.role === 'HEALTH_WORKER') navigate('/doctor/dashboard');
      if (data.user.role === 'ADMIN') navigate('/admin');
      
    } catch (err: any) {
      setError(err.message || err.response?.data?.message || 'Failed to login.');
    } finally {
      setIsLoading(false);
    }
  };

  const getTitle = () => {
    if (roleContext === 'patient') return 'Patient Portal';
    if (roleContext === 'doctor') return 'Healthcare Officer Portal';
    return 'Admin Portal';
  };

  return (
    <div className="min-h-screen bg-mamacare-bg flex items-center justify-center p-4 sm:p-8">
      <div className="flex flex-col lg:flex-row bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] w-full max-w-[1100px] min-h-[650px] overflow-hidden">
        
        {/* Left Side - Brand Panel */}
        <div className="hidden lg:flex lg:w-[45%] bg-gradient-to-br from-mamacare-dark to-[#005548] p-12 flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
          <div className="relative z-10 bg-white/95 p-8 rounded-full shadow-2xl mb-8">
            <img src={logo} alt="MamaCare+" className="w-32 h-32 object-contain" />
          </div>
          <h2 className="relative z-10 text-white text-4xl font-bold tracking-tight mb-4 text-center">MamaCare+</h2>
          <p className="relative z-10 text-mamacare-bg/80 text-center text-sm font-medium max-w-xs leading-relaxed">
            {getTitle()}
          </p>
        </div>

        {/* Right Side - Form Panel */}
        <div className="w-full lg:w-[55%] p-8 sm:p-12 lg:p-16 flex flex-col justify-center bg-white">
          <div className="mb-10 text-center lg:text-left">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">Welcome back</h1>
            <p className="text-gray-500 text-sm">Log in to your {getTitle()} account.</p>
          </div>

          {error && <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">{error}</div>}

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark focus:bg-white transition-all"
                required 
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark focus:bg-white transition-all pr-12"
                  required 
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-mamacare-dark"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-mamacare-dark hover:bg-mamacare-dark/90 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all"
            >
              {isLoading ? 'Authenticating...' : 'Log In'}
            </button>
          </form>

          <div className="mt-8 text-center">
            <Link to="/" className="text-sm font-semibold text-gray-500 hover:text-mamacare-dark">
              &larr; Back to Role Selection
            </Link>
            {roleContext !== 'admin' && (
              <p className="mt-4 text-sm text-gray-600">
                Don't have an account? <Link to={`/${roleContext}/signup`} className="font-bold text-mamacare-dark hover:underline">Sign up</Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}