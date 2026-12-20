import { useEffect, useState } from 'react';
import { Loader2, Save, User, Phone, Stethoscope, Building2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../../api/axiosClient';

const SPECIALTY_OPTIONS = [
  'General Medicine',
  'Obstetrics & Gynecology',
  'Pediatrics',
  'Internal Medicine',
  'Family Medicine',
  'General Surgery',
  'Other',
];

export default function DoctorProfile() {
  const [worker, setWorker] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    specialty: 'General Medicine',
    availabilityStatus: 'AVAILABLE',
  });

  useEffect(() => {
    axiosClient
      .get('/healthcare-workers/me')
      .then((res: any) => {
        const w = res.data?.worker || res.data?.data;
        if (!w) return;
        setWorker(w);
        setFormData({
          fullName: w.user?.fullName || '',
          phone: w.user?.phone || '',
          specialty: w.specialty || 'General Medicine',
          availabilityStatus: w.availabilityStatus || 'AVAILABLE',
        });
      })
      .catch(() => {
        try {
          const cached = JSON.parse(localStorage.getItem('mamacare_user') || '{}');
          setFormData((prev) => ({
            ...prev,
            fullName: cached.fullName || '',
            phone: cached.phone || '',
          }));
        } catch {
          // ignore
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim()) return toast.error('Full name is required.');

    setSaving(true);
    try {
      const res = await axiosClient.patch('/healthcare-workers/me', {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        specialty: formData.specialty,
        availabilityStatus: formData.availabilityStatus,
      });

      const updatedWorker = res.data?.worker;
      if (updatedWorker) setWorker(updatedWorker);

      try {
        const cached = JSON.parse(localStorage.getItem('mamacare_user') || '{}');
        localStorage.setItem(
          'mamacare_user',
          JSON.stringify({
            ...cached,
            fullName: formData.fullName.trim(),
            phone: formData.phone.trim(),
            specialty: formData.specialty,
            availabilityStatus: formData.availabilityStatus,
          })
        );
        window.dispatchEvent(new CustomEvent('mamacare:user-updated'));
      } catch {
        // ignore
      }

      toast.success('Profile updated successfully.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d] transition-all disabled:bg-gray-50 disabled:text-gray-400';
  const labelClass = 'block text-sm font-semibold text-gray-800 mb-1.5';

  if (loading) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10 flex items-center justify-center text-gray-500 gap-2">
        <Loader2 className="animate-spin" size={18} /> Loading your profile...
      </div>
    );
  }

  const facObj = typeof worker?.facility === 'object' && worker?.facility !== null ? worker.facility : null;
  const facilityName = facObj?.name || (typeof worker?.facility === 'string' ? worker.facility : 'Not assigned');
  const facilityAddress = facObj?.address
    ? typeof facObj.address === 'string'
      ? facObj.address
      : [facObj.address.city || facObj.address.lga, facObj.address.state].filter(Boolean).join(', ')
    : '';

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#004D40]">My Profile</h1>
        <p className="text-sm text-gray-500 mt-1">
          Update your personal and professional details.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Read-only Facility & Email */}
        <div className="bg-white rounded-2xl border border-[#E6F4F1] p-6 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="text-[#00765d]" size={18} />
            <h2 className="text-base font-semibold text-[#004D40]">Assigned Facility</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500">Facility</p>
              <p className="text-sm font-semibold text-gray-800">{facilityName}</p>
              {facilityAddress && <p className="text-xs text-gray-500">{facilityAddress}</p>}
            </div>
            <div>
              <p className="text-xs text-gray-500">Email</p>
              <p className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                <Mail size={14} className="text-gray-400" />
                {worker?.user?.email || '—'}
              </p>
            </div>
          </div>
          <p className="text-xs text-gray-400">
            Facility assignment and email are managed by your facility admin.
          </p>
        </div>

        {/* Editable Details */}
        <div className="bg-white rounded-2xl border border-[#E6F4F1] p-6 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <User className="text-[#00765d]" size={18} />
            <h2 className="text-base font-semibold text-[#004D40]">Personal & Professional Details</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Full Name</label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>Phone Number</label>
              <div className="relative">
                <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className={`${inputClass} pl-9`}
                  placeholder="08012345678"
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Specialty</label>
              <div className="relative">
                <Stethoscope
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
                <select
                  name="specialty"
                  value={formData.specialty}
                  onChange={handleChange}
                  className={`${inputClass} pl-9`}
                >
                  {SPECIALTY_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={labelClass}>Availability Status</label>
              <select
                name="availabilityStatus"
                value={formData.availabilityStatus}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="AVAILABLE">Available</option>
                <option value="UNAVAILABLE">Unavailable</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-[#00765d] hover:bg-[#00614d] text-white text-sm font-semibold px-6 py-3 rounded-lg transition-all disabled:opacity-60 flex items-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Saving...
              </>
            ) : (
              <>
                <Save size={16} /> Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}