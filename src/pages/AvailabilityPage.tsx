import { useState, useEffect } from 'react';
import { Clock, Save, Loader2 } from 'lucide-react';
import axiosClient from '../api/axiosClient';

const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

// Default schedule in case the doctor doesn't have one yet
const DEFAULT_SCHEDULE = {
  monday: { start: "09:00", end: "17:00", isAvailable: true },
  tuesday: { start: "09:00", end: "17:00", isAvailable: true },
  wednesday: { start: "09:00", end: "17:00", isAvailable: true },
  thursday: { start: "09:00", end: "17:00", isAvailable: true },
  friday: { start: "09:00", end: "17:00", isAvailable: true },
  saturday: { start: "09:00", end: "13:00", isAvailable: false },
  sunday: { start: "09:00", end: "13:00", isAvailable: false }
};

export default function AvailabilityPage() {
  const [workingHours, setWorkingHours] = useState<any>(DEFAULT_SCHEDULE);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axiosClient.get('/healthcare-workers/me');
        // If the doctor has saved hours, use them. Otherwise, keep the defaults.
        if (res.data?.worker?.workingHours) {
          setWorkingHours({ ...DEFAULT_SCHEDULE, ...res.data.worker.workingHours });
        }
      } catch (error) {
        console.error("Failed to fetch profile", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleUpdate = (day: string, field: string, value: any) => {
    setWorkingHours((prev: any) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value }
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await axiosClient.patch('/healthcare-workers/me/working-hours', { workingHours });
      alert("Availability updated successfully!");
    } catch (error) {
      alert("Failed to update availability");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Availability</h1>
          <p className="text-sm text-gray-500 mt-1">Set your working hours so patients know when to book you.</p>
        </div>
        <button onClick={handleSave} disabled={isSaving} className="bg-mamacare-dark text-white px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 disabled:opacity-50">
          {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />} Save Changes
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
        {daysOfWeek.map(day => {
          // Safe access to prevent crashes
          const dayData = workingHours[day] || { start: "09:00", end: "17:00", isAvailable: false };
          const isActive = dayData.isAvailable;

          return (
            <div key={day} className={`flex flex-col md:flex-row md:items-center justify-between p-4 rounded-xl border transition-colors ${isActive ? 'border-mamacare-dark/30 bg-mamacare-bg/50' : 'border-gray-100 bg-gray-50'}`}>
              <div className="flex items-center gap-4 mb-4 md:mb-0">
                <input 
                  type="checkbox" 
                  checked={isActive} 
                  onChange={e => handleUpdate(day, 'isAvailable', e.target.checked)}
                  className="w-5 h-5 text-mamacare-dark rounded focus:ring-mamacare-dark cursor-pointer"
                />
                <span className={`font-semibold capitalize w-24 ${isActive ? 'text-gray-900' : 'text-gray-400'}`}>{day}</span>
              </div>

              {isActive && (
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-gray-400" />
                  <input 
                    type="time" 
                    value={dayData.start || '09:00'} 
                    onChange={e => handleUpdate(day, 'start', e.target.value)}
                    className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-mamacare-dark outline-none"
                  />
                  <span className="text-gray-500 text-sm">to</span>
                  <input 
                    type="time" 
                    value={dayData.end || '17:00'} 
                    onChange={e => handleUpdate(day, 'end', e.target.value)}
                    className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-mamacare-dark outline-none"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}