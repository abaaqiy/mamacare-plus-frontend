import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Loader2, ShieldCheck, Mail, Phone } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';
import PasswordInput from '../components/PasswordInput';
import { validatePassword } from '../utils/passwordPolicy';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [channel, setChannel] = useState<'EMAIL' | 'PHONE'>('EMAIL');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const stateData = (location.state as any) || {};
    const storedId = sessionStorage.getItem('reset_identifier');
    const storedChannel = sessionStorage.getItem('reset_channel') as 'EMAIL' | 'PHONE' | null;

    const resolvedId = stateData.identifier || storedId || '';
    if (!resolvedId) {
      toast.error('No reset session found. Please start over.');
      navigate('/forgot-password', { replace: true });
      return;
    }

    const resolvedChannel = stateData.channel || storedChannel || (resolvedId.includes('@') ? 'EMAIL' : 'PHONE');
    setIdentifier(resolvedId);
    setChannel(resolvedChannel);
  }, [location.state, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (otp.length !== 6) {
      setError('Please enter the 6-digit code.');
      return;
    }

    const policyResult = validatePassword(newPassword, {
      email: channel === 'EMAIL' ? identifier : undefined,
    });
    if (!policyResult.valid) {
      setError(policyResult.message);
      return;
    }

    setIsSubmitting(true);
    try {
      await axiosClient.post('/auth/reset-password', { identifier, otp, newPassword });
      sessionStorage.removeItem('reset_identifier');
      sessionStorage.removeItem('reset_channel');
      toast.success('Password reset successful. Please log in.');
      navigate('/');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to reset password.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-mamacare-bg flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-md p-8">
        <div className="flex flex-col items-center mb-6">
          <img src={logo} alt="MamaCare+" className="h-16 mb-4" />
          <div className="w-14 h-14 bg-mamacare-dark/10 text-mamacare-dark rounded-full flex items-center justify-center mb-3">
            {channel === 'EMAIL' ? <Mail size={26} /> : <Phone size={26} />}
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Reset your password</h1>
          <p className="text-sm text-gray-500 text-center mt-1">
            Enter the code sent to{' '}
            <strong>{channel === 'EMAIL' ? identifier : identifier}</strong> and choose a new password.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Reset code</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full text-center text-2xl tracking-[0.5em] font-bold px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <PasswordInput
              value={newPassword}
              onChange={setNewPassword}
              context={{ email: channel === 'EMAIL' ? identifier : undefined }}
              placeholder="New password"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-mamacare-dark text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : <ShieldCheck size={18} />}
            {isSubmitting ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Didn't get the code?{' '}
          <Link to="/forgot-password" className="text-mamacare-dark font-semibold hover:underline">
            Send again
          </Link>
        </p>
      </div>
    </div>
  );
}