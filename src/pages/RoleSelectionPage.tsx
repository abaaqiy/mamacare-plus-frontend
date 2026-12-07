import { useNavigate } from 'react-router-dom';
import { User, Stethoscope, ShieldCheck } from 'lucide-react';
import logo from '../assets/mamacare-logo.png';

export default function RoleSelectionPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-mamacare-bg flex flex-col items-center justify-center p-4">
      <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md text-center mb-8">
        <img src={logo} alt="MamaCare+" className="w-24 h-24 object-contain mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome to MamaCare+</h1>
        <p className="text-gray-500 text-sm mb-8">Please select how you want to access the platform.</p>

        <div className="space-y-4">
          {/* Patient Button */}
          <button 
            onClick={() => navigate('/patient/login')}
            className="w-full flex items-center justify-between p-4 border-2 border-gray-100 rounded-xl hover:border-mamacare-dark hover:bg-mamacare-bg transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center">
                <User size={24} />
              </div>
              <div className="text-left">
                <p className="font-bold text-gray-900">I am a Patient</p>
                <p className="text-xs text-gray-500">Book appointments and chat with doctors.</p>
              </div>
            </div>
          </button>

          {/* Doctor Button */}
          <button 
            onClick={() => navigate('/doctor/login')}
            className="w-full flex items-center justify-between p-4 border-2 border-gray-100 rounded-xl hover:border-mamacare-dark hover:bg-mamacare-bg transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-mamacare-light/20 text-mamacare-light rounded-full flex items-center justify-center">
                <Stethoscope size={24} />
              </div>
              <div className="text-left">
                <p className="font-bold text-gray-900">I am a Healthcare Officer</p>
                <p className="text-xs text-gray-500">Manage appointments and patient records.</p>
              </div>
            </div>
          </button>

          {/* Admin Button */}
          <button 
            onClick={() => navigate('/admin/login')}
            className="w-full flex items-center justify-between p-4 border-2 border-gray-100 rounded-xl hover:border-mamacare-dark hover:bg-mamacare-bg transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-50 text-orange-500 rounded-full flex items-center justify-center">
                <ShieldCheck size={24} />
              </div>
              <div className="text-left">
                <p className="font-bold text-gray-900">I am an Admin</p>
                <p className="text-xs text-gray-500">Manage facilities and system settings.</p>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}