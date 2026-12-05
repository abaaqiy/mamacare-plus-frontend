import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser } from '../api/auth';
import logo from '../assets/mamacare-logo.png';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

      // 2. Save token and user data for valid roles
      localStorage.setItem('mamacare_token', data.token);
      localStorage.setItem('mamacare_user', JSON.stringify(data.user));
      
      // 3. Redirect based on role
      if (data.user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/overview');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to login. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="flex flex-col md:flex-row bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden min-h-[500px]">
        
        {/* Left Side - Brand Panel */}
        <div className="md:w-1/2 bg-mamacare-dark p-10 flex flex-col items-center justify-center text-center">
          <div className="bg-white p-4 rounded-full mb-6">
            <img src={logo} alt="MamaCare+" className="w-24 h-24 object-contain" />
          </div>
          <h2 className="text-white text-3xl font-bold mb-2">MamaCare+</h2>
          <p className="text-mamacare-light text-sm">Healthcare Dashboard</p>
        </div>

        {/* Right Side - Form Panel */}
        <div className="md:w-1/2 p-10 flex flex-col justify-center">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-800">Login to your account</h1>
            <p className="text-sm text-gray-500 mt-2">Enter your email to log in to your account</p>
          </div>

          {/* Error Message Box */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-mamacare-dark transition-all"
                placeholder="you@example.com"
                required 
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-mamacare-dark transition-all"
                placeholder="••••••••"
                required 
              />
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-mamacare-dark hover:bg-mamacare-dark/90 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors mt-4 shadow-sm"
            >
              {isLoading ? 'Logging in...' : 'Log In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}