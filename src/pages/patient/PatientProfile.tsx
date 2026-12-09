import { useState, useEffect } from 'react';
import { User, Mail, Phone, Building2, Save, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../../api/axiosClient';

export default function PatientProfile() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({ fullName: '', email: '', phone: '', facilityName: '' });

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
          } catch (e) { console.error(e); }
        }
        setFormData({ fullName: user.fullName || '', email: user.email || '', phone: user.phone || '', facilityName });
      } catch (error) { toast.error('Failed to load profile'); } finally { setIsLoading(false); }
    };
    fetchProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await axiosClient.patch('/auth/profile', { fullName: formData.fullName, phone: formData.phone });
      const userString = localStorage.getItem('mamacare_user');
      if (userString) {
        const user = JSON.parse(userString);
        user.fullName = formData.fullName;
        user.phone = formData.phone;
        localStorage.setItem('mamacare_user', JSON.stringify(user));
      }
      window.dispatchEvent(new CustomEvent('mamacare:user-updated', { detail: { fullName: formData.fullName } }));
      toast.success('Profile updated!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally { setIsSaving(false); }
  };

  if (isLoading) return <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">My Profile</h1>
        <p className="text-xs md:text-sm text-gray-500 mt-1">Manage your personal information.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-mamacare-dark p-6 md:p-8 flex items-center gap-4 md:gap-6">
          <div className="w-16 h-16 md:w-24 md:h-24 bg-white/20 rounded-full flex items-center justify-center text-white text-2xl md:text-3xl font-bold border-4 border-white/30 shrink-0">
            {formData.fullName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg md:text-2xl font-bold text-white truncate">{formData.fullName}</h2>
            <p className="text-xs md:text-sm text-mamacare-bg/80 flex items-center gap-2 mt-1"><ShieldCheck size={14} /> Patient Account</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-4 md:p-8 space-y-4 md:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2 flex items-center gap-2"><User size={14} className="text-gray-400" /> Full Name</label>
              <input type="text" value={formData.fullName} onChange={(e) => setFormData({...formData, fullName: e.target.value})} className="w-full px-4 py-2.5 md:py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-mamacare-dark" required />
            </div>
            <div>
              <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2 flex items-center gap-2"><Phone size={14} className="text-gray-400" /> Phone Number</label>
              <input type="text" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full px-4 py-2.5 md:py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-mamacare-dark" required />
            </div>
            <div>
              <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2 flex items-center gap-2"><Mail size={14} className="text-gray-400" /> Email Address</label>
              <input type="email" value={formData.email} disabled className="w-full px-4 py-2.5 md:py-3 bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-500 cursor-not-allowed" />
            </div>
            <div>
              <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 md:mb-2 flex items-center gap-2"><Building2 size={14} className="text-gray-400" /> Facility</label>
              <input type="text" value={formData.facilityName} disabled className="w-full px-4 py-2.5 md:py-3 bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-500 cursor-not-allowed" />
            </div>
          </div>
          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button type="submit" disabled={isSaving} className="w-full md:w-auto bg-mamacare-dark text-white px-6 md:px-8 py-2.5 md:py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-mamacare-dark/90 disabled:opacity-50">
              {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />} Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}