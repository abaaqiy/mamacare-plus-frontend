import { useState, useEffect } from 'react';
import { User, Mail, Phone, Building2, Save, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../../api/axiosClient';

export default function PatientProfile() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    facilityName: '',
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axiosClient.get('/auth/me');
        const user = res.data.user;

        let facilityName = 'Not Assigned';
        if (user.facility) {
          try {
            const facRes = await axiosClient.get(`/facilities/${user.facility}`);
            facilityName = facRes.data.facility?.name || 'Unknown Facility';
          } catch (e) {
            console.error('Failed to fetch facility details', e);
          }
        }

        setFormData({
          fullName: user.fullName || '',
          email: user.email || '',
          phone: user.phone || '',
          facilityName,
        });
      } catch (error) {
        toast.error('Failed to load profile');
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await axiosClient.patch('/auth/profile', {
        fullName: formData.fullName,
        phone: formData.phone,
      });

      // 1. Persist to localStorage so a page refresh picks up the new name
      const userString = localStorage.getItem('mamacare_user');
      if (userString) {
        const user = JSON.parse(userString);
        user.fullName = formData.fullName;
        user.phone = formData.phone;
        localStorage.setItem('mamacare_user', JSON.stringify(user));
      }

      // 2. Notify any mounted layout to re-read the user (headers, sidebars, etc.)
      //    Same-tab writes don't fire the native `storage` event, so we use a custom one.
      window.dispatchEvent(
        new CustomEvent('mamacare:user-updated', {
          detail: { fullName: formData.fullName, phone: formData.phone },
        })
      );

      toast.success('Profile updated successfully!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="animate-spin text-mamacare-dark" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your personal information.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-mamacare-dark p-8 flex items-center gap-6">
          <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center text-white text-3xl font-bold border-4 border-white/30">
            {formData.fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">{formData.fullName}</h2>
            <p className="text-mamacare-bg/80 flex items-center gap-2 mt-1">
              <ShieldCheck size={16} /> Patient Account
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <User size={16} className="text-gray-400" /> Full Name
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Phone size={16} className="text-gray-400" /> Phone Number
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Mail size={16} className="text-gray-400" /> Email Address
              </label>
              <input
                type="email"
                value={formData.email}
                disabled
                className="w-full px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 cursor-not-allowed"
                title="Email cannot be changed"
              />
              <p className="text-xs text-gray-400 mt-1">Contact support to change your email.</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Building2 size={16} className="text-gray-400" /> Registered Facility
              </label>
              <input
                type="text"
                value={formData.facilityName}
                disabled
                className="w-full px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 cursor-not-allowed"
              />
              <p className="text-xs text-gray-400 mt-1">Contact the admin to change your facility.</p>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              type="submit"
              disabled={isSaving}
              className="bg-mamacare-dark text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-mamacare-dark/90 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}