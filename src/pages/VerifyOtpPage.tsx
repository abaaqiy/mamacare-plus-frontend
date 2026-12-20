import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldCheck, Mail } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';
import { connectSocket } from '../api/socket';
import OtpInput, { type OtpInputHandle } from '../components/OtpInput';

export default function VerifyOtpPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState('');
  const otpRef = useRef<OtpInputHandle>(null);

  useEffect(() => {
    const stateData = (location.state as any) || {};
    const storedPurpose = sessionStorage.getItem('otp_purpose');
    if (storedPurpose !== 'SIGNUP') {
      toast.error('No pending verification found.');
      navigate('/login', { replace: true });
      return;
    }
    const resolvedEmail = stateData.email || sessionStorage.getItem('otp_email') || '';
    if (!resolvedEmail) {
      toast.error('No pending signup found.');
      navigate('/patient/signup', { replace: true });
      return;
    }
    setEmail(resolvedEmail);
    setTimeout(() => otpRef.current?.focus(), 100);
  }, [location.state, navigate]);

  const submitOtp = async (code: string) => {
    setError('');
    if (code.length !== 6) {
      setError('Please enter the 6-digit code.');
      return;
    }

    setIsVerifying(true);
    try {
      const res = await axiosClient.post('/auth/verify-signup', { email, otp: code });
      const { token, user } = res.data || {};

      sessionStorage.removeItem('otp_email');
      sessionStorage.removeItem('otp_purpose');
      sessionStorage.removeItem('otp_signup_payload');

      // Auto-login if backend returned token + user
      if (token && user) {
        localStorage.setItem('mamacare_token', token);
        localStorage.setItem('mamacare_user', JSON.stringify(user));
        connectSocket();
        toast.success('Email verified! Let’s set up your profile.');
        if (user.role === 'MOTHER' && !user.onboardingComplete) {
          navigate('/patient/onboarding', { replace: true });
        } else if (user.role === 'MOTHER') {
          navigate('/patient/dashboard', { replace: true });
        } else {
          navigate('/login');
        }
      } else {
        toast.success('Email verified! You can now log in.');
        navigate('/login');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Verification failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitOtp(otp);
  };

  const handleResend = async () => {
    setIsResending(true);
    try {
      const payload = sessionStorage.getItem('otp_signup_payload');
      if (!payload) {
        toast.error('Please sign up again to resend the code.');
        return;
      }
      await axiosClient.post('/auth/register', JSON.parse(payload));
      toast.success('A new code has been sent.');
      setOtp('');
      setTimeout(() => otpRef.current?.focus(), 100);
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
            <Mail size={26} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Verify your email</h1>
          <p className="text-sm text-gray-500 text-center mt-1">
            We sent a 6-digit code to <strong>{email}</strong>
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg">{error}</div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <OtpInput
            ref={otpRef}
            value={otp}
            onChange={setOtp}
            onComplete={submitOtp}
            label="Verification code"
            disabled={isVerifying}
          />

          <button
            type="submit"
            disabled={isVerifying || otp.length !== 6}
            className="w-full bg-mamacare-dark text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isVerifying ? <Loader2 className="animate-spin" size={18} /> : <ShieldCheck size={18} />}
            {isVerifying ? 'Verifying...' : 'Verify Email'}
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
          Wrong email?{' '}
          <a href="/patient/signup" className="text-mamacare-dark underline">
            Start over
          </a>
        </p>
      </div>
    </div>
  );
}