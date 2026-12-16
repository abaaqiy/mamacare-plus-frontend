import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Mail, Phone, UserSearch } from 'lucide-react';
import { toast } from 'sonner';
import logo from '../assets/mamacare-logo.png';
import axiosClient from '../api/axiosClient';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = identifier.trim();
    if (!trimmed) {
      toast.error('Please enter your email or phone number.');
      return;
    }

    setIsSubmitting(true);
    try {
      await axiosClient.post('/auth/forgot-password', { identifier: trimmed });
      toast.success('If an account exists, a reset code has been sent.');

      const isEmail = trimmed.includes('@');
      sessionStorage.setItem('reset_identifier', trimmed);
      sessionStorage.setItem('reset_channel', isEmail ? 'EMAIL' : 'PHONE');

      navigate('/reset-password', { state: { identifier: trimmed, channel: isEmail ? 'EMAIL' : 'PHONE' } });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Something went wrong.');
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
            <UserSearch size={26} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Forgot password?</h1>
          <p className="text-sm text-gray-500 text-center mt-1">
            Enter your email or phone number and we'll send you a code to reset it.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email or Phone Number
            </label>
            <input
              type="text"
              placeholder="name@example.com or +2348012345678"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
              required
            />
            <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
              <Mail size={12} /> If it contains "@" → code goes to email
              <span className="mx-1">·</span>
              <Phone size={12} /> Otherwise → code goes via SMS
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-mamacare-dark text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Send Reset Code'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Remembered it?{' '}
          <Link to="/" className="text-mamacare-dark font-semibold hover:underline">
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}