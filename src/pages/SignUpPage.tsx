import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';

export default function SignUpPage() {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setIsLoading(true);

    try {
      // NOTE: Backend currently blocks public creation of ADMIN/HEALTH_WORKER.
      await axiosClient.post('/auth/register', {
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password,
        role: 'HEALTH_WORKER' 
      });
      
      alert("Account created successfully! Please log in.");
      navigate('/login');
      
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mamacare-bg flex items-center justify-center p-4 sm:p-8">
      {/* Main Card */}
      <div className="flex flex-col lg:flex-row bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] w-full max-w-[1100px] min-h-[700px] overflow-hidden">
        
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
            Join MamaCare+
          </h2>
          <p className="relative z-10 text-mamacare-bg/80 text-center text-sm font-medium max-w-xs leading-relaxed">
            Create an account to start managing maternal healthcare seamlessly.
          </p>
        </div>

        {/* Right Side - Form Panel */}
        <div className="w-full lg:w-[55%] p-8 sm:p-12 lg:p-16 flex flex-col justify-center bg-white">
          
          {/* Mobile Logo */}
          <div className="lg:hidden flex justify-center mb-8">
            <img src={logo} alt="MamaCare+" className="h-16 object-contain" />
          </div>

          <div className="mb-8 text-center lg:text-left">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">Create an account</h1>
            <p className="text-gray-500 text-sm">
              Enter your details to register as a healthcare provider.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-md text-sm animate-pulse">
              {error}
            </div>
          )}

          <form onSubmit={handleSignUp} className="space-y-5">
            
            {/* Username / Full Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
              <input 
                type="text" 
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-mamacare-dark focus:bg-white transition-all duration-200"
                placeholder="Dr. Damola"
                required 
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
              <input 
                type="email" 
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-mamacare-dark focus:bg-white transition-all duration-200"
                placeholder="doctor@mamacare.com"
                required 
              />
            </div>
            
            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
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

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Confirm Password</label>
              <div className="relative">
                <input 
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                  className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-mamacare-dark focus:bg-white transition-all duration-200 pr-12"
                  placeholder="••••••••"
                  required 
                />
                <button 
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-mamacare-dark transition-colors"
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-mamacare-dark hover:bg-mamacare-dark/90 disabled:opacity-70 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-mamacare-dark/30 transition-all duration-200 transform hover:-translate-y-0.5 mt-2"
            >
              {isLoading ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>

          {/* Login Link */}
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-600">
              Already have an account? <Link to="/login" className="font-bold text-mamacare-dark hover:underline">Log in</Link>
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}