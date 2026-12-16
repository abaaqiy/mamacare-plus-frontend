import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldCheck, Mail, Phone } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';

type Channel = 'EMAIL' | 'PHONE';

export default function VerifyOtpPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [channel, setChannel] = useState<Channel>('EMAIL');
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const stateData = (location.state as any) || {};
    const storedPurpose = sessionStorage.getItem('otp_purpose');
    if (storedPurpose !== 'SIGNUP') {
      toast.error('No pending verification found.');
      navigate('/', { replace: true });
      return;
    }

    const resolvedEmail = stateData.email || sessionStorage.getItem('otp_email') || '';
    const resolvedPhone = stateData.phone || sessionStorage.getItem('otp_phone') || '';
    const resolvedChannel =
      stateData.channel || sessionStorage.getItem('otp_channel') || 'EMAIL';

    setEmail(resolvedEmail);
    setPhone(resolvedPhone);
    setChannel(resolvedChannel);
  }, [location.state, navigate]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (otp.length !== 6) {
      setError('Please enter the 6-digit code.');
      return;
    }

    setIsVerifying(true);
    try {
      const body =
        channel === 'EMAIL'
          ? { email, otp }
          : { phone, otp };
      await axiosClient.post('/auth/verify-signup', body);

      sessionStorage.removeItem('otp_email');
      sessionStorage.removeItem('otp_phone');
      sessionStorage.removeItem('otp_purpose');
      sessionStorage.removeItem('otp_channel');
      sessionStorage.removeItem('otp_signup_payload');

      toast.success('Account created! You can now log in.');
      navigate('/');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Verification failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    try {
      const payload = sessionStorage.getItem('otp_signup_payload');
      if (!payload) {
        toast.error('Please sign up again to resend the code.');
        return;
      }
      const res = await axiosClient.post('/auth/register', JSON.parse(payload));
      toast.success(
        res.data.channel === 'EMAIL'
          ? 'New code sent to your email.'
          : 'New code sent to your phone.'
      );
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to resend code.');
    } finally {
      setIsResending(false);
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
          <h1 className="text-2xl font-bold text-gray-900">Verify your {channel === 'EMAIL' ? 'email' : 'phone'}</h1>
          <p className="text-sm text-gray-500 text-center mt-1">
            We sent a 6-digit code to{' '}
            <strong>{channel === 'EMAIL' ? email : phone}</strong>
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg">{error}</div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Verification code
            </label>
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

          <button
            type="submit"
            disabled={isVerifying}
            className="w-full bg-mamacare-dark text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isVerifying ? <Loader2 className="animate-spin" size={18} /> : <ShieldCheck size={18} />}
            {isVerifying ? 'Verifying...' : 'Verify & Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-500">
          Didn't get the code?{' '}
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="text-mamacare-dark font-semibold hover:underline disabled:opacity-50"
          >
            {isResending ? 'Sending...' : 'Resend code'}
          </button>
        </div>

        <p className="mt-4 text-center text-xs text-gray-400">
          Wrong details?{' '}
          <a href="/patient/signup" className="text-mamacare-dark underline">
            Start over
          </a>
        </p>
      </div>
    </div>
  );
}