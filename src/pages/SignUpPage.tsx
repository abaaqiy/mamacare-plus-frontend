import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';

export default function SignUpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Determine role safely
  const isPatient = location.pathname.includes('patient');
  const roleContext = isPatient ? 'patient' : 'doctor';

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    facilityId: ''
  });
  
  const [facilities, setFacilities] = useState<any[]>([]);
  const [isFetchingFacilities, setIsFetchingFacilities] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Fetch facilities only if it's a patient
  useEffect(() => {
    if (!isPatient) return;

    const fetchFacilities = async () => {
      setIsFetchingFacilities(true);
      try {
        const res = await axiosClient.get('/facilities');
        // Bulletproof fallback for array shape
        const data = res.data.facilities || res.data.data || (Array.isArray(res.data) ? res.data : []);
        setFacilities(data);
      } catch (err) {
        console.error("Failed to load facilities", err);
      } finally {
        setIsFetchingFacilities(false);
      }
    };
    
    fetchFacilities();
  }, [isPatient]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (isPatient && !formData.facilityId) {
      setError('Please select a healthcare facility.');
      return;
    }

    setIsLoading(true);

    try {
      const role = isPatient ? 'MOTHER' : 'HEALTH_WORKER';
      
      await axiosClient.post('/auth/register', {
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role: role,
        facilityId: isPatient ? formData.facilityId : undefined
      });
      
      alert("Account created successfully! Please log in.");
      navigate(`/${roleContext}/login`);
      
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create account.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mamacare-bg flex items-center justify-center p-4 sm:p-8">
      <div className="flex flex-col lg:flex-row bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] w-full max-w-[1100px] min-h-[700px] overflow-hidden">
        
        {/* Left Side - Brand Panel */}
        <div className="hidden lg:flex lg:w-[45%] bg-gradient-to-br from-mamacare-dark to-[#005548] p-12 flex-col items-center justify-center relative overflow-hidden">
          <div className="relative z-10 bg-white/95 p-8 rounded-full shadow-2xl mb-8">
            <img src={logo} alt="MamaCare+" className="w-32 h-32 object-contain" />
          </div>
          <h2 className="relative z-10 text-white text-4xl font-bold tracking-tight mb-4 text-center">Join MamaCare+</h2>
        </div>

        {/* Right Side - Form Panel */}
        <div className="w-full lg:w-[55%] p-8 sm:p-12 lg:p-16 flex flex-col justify-center bg-white">
          <div className="mb-8 text-center lg:text-left">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">
              {isPatient ? 'Patient Sign Up' : 'Healthcare Officer Sign Up'}
            </h1>
            <p className="text-gray-500 text-sm">Create your account to get started.</p>
          </div>

          {error && <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">{error}</div>}

          <form onSubmit={handleSignUp} className="space-y-4">
            <input 
              type="text" 
              placeholder="Full Name" 
              value={formData.fullName} 
              onChange={(e) => setFormData({...formData, fullName: e.target.value})} 
              className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark" 
              required 
            />
            
            <input 
              type="email" 
              placeholder="Email Address" 
              value={formData.email} 
              onChange={(e) => setFormData({...formData, email: e.target.value})} 
              className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark" 
              required 
            />
            
            <input 
              type="text" 
              placeholder="Phone Number" 
              value={formData.phone} 
              onChange={(e) => setFormData({...formData, phone: e.target.value})} 
              className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark" 
              required 
            />

            {/* FACILITY DROPDOWN (Only for Patients) */}
            {isPatient && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Select Healthcare Facility</label>
                <div className="relative">
                  <select 
                    value={formData.facilityId} 
                    onChange={(e) => setFormData({...formData, facilityId: e.target.value})}
                    className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark appearance-none"
                    required
                  >
                    <option value="">Choose a clinic or hospital...</option>
                    {isFetchingFacilities ? (
                      <option disabled>Loading facilities...</option>
                    ) : (
                      facilities.map((f: any) => (
                        <option key={f._id} value={f._id}>{f.name} ({f.address?.city})</option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            )}
            
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="Password (min 8 chars)" 
                value={formData.password} 
                onChange={(e) => setFormData({...formData, password: e.target.value})} 
                className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark pr-12" 
                required 
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <input 
              type="password" 
              placeholder="Confirm Password" 
              value={formData.confirmPassword} 
              onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})} 
              className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark" 
              required 
            />

            <button 
              type="submit" 
              disabled={isLoading || (isPatient && isFetchingFacilities)} 
              className="w-full flex items-center justify-center bg-mamacare-dark hover:bg-mamacare-dark/90 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all mt-4 disabled:opacity-70"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : (isPatient ? 'Sign Up as Patient' : 'Sign Up as Doctor')}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-600">
            Already have an account? <Link to={`/${roleContext}/login`} className="font-bold text-mamacare-dark hover:underline">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}