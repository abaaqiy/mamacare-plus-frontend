import { useState, useEffect } from 'react';
import { Clock, Save, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../api/axiosClient';

const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const DEFAULT_SCHEDULE = {
  monday: { start: "09:00", end: "17:00", isAvailable: true },
  tuesday: { start: "09:00", end: "17:00", isAvailable: true },
  wednesday: { start: "09:00", end: "17:00", isAvailable: true },
  thursday: { start: "09:00", end: "17:00", isAvailable: true },
  friday: { start: "09:00", end: "17:00", isAvailable: true },
  saturday: { start: "09:00", end: "13:00", isAvailable: false },
  sunday: { start: "09:00", end: "13:00", isAvailable: false },
};

// Normalize any incoming workingHours object to ensure every day has valid fields
const normalizeSchedule = (incoming: any) => {
  const result: any = {};
  for (const day of daysOfWeek) {
    const d = incoming?.[day] || {};
    result[day] = {
      start: typeof d.start === 'string' && /^\d{2}:\d{2}$/.test(d.start) ? d.start : DEFAULT_SCHEDULE[day as keyof typeof DEFAULT_SCHEDULE].start,
      end: typeof d.end === 'string' && /^\d{2}:\d{2}$/.test(d.end) ? d.end : DEFAULT_SCHEDULE[day as keyof typeof DEFAULT_SCHEDULE].end,
      isAvailable: !!d.isAvailable,
    };
  }
  return result;
};

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export default function AvailabilityPage() {
  const [workingHours, setWorkingHours] = useState<any>(DEFAULT_SCHEDULE);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axiosClient.get('/healthcare-workers/me');
        if (res.data?.worker?.workingHours) {
          setWorkingHours(normalizeSchedule(res.data.worker.workingHours));
        } else {
          setWorkingHours(normalizeSchedule({}));
        }
      } catch (error) {
        console.error('Failed to fetch profile', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleUpdate = (day: string, field: string, value: any) => {
    setWorkingHours((prev: any) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  };

  const dayErrors = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    for (const day of daysOfWeek) {
      const d = workingHours[day];
      if (!d?.isAvailable) continue;
      if (!d.start || !d.end) {
        errs[day] = 'Start and end times are required';
        continue;
      }
      if (toMinutes(d.start) >= toMinutes(d.end)) {
        errs[day] = 'End time must be after start time';
      }
    }
    return errs;
  };

  const errors = dayErrors();
  const hasErrors = Object.keys(errors).length > 0;

  const handleSave = async () => {
    if (hasErrors) {
      toast.error('Fix the highlighted days before saving.');
      return;
    }

    setIsSaving(true);
    try {
      // Send a clean, normalized workingHours object with all 7 days
      const cleanSchedule: any = {};
      for (const day of daysOfWeek) {
        const d = workingHours[day];
        cleanSchedule[day] = {
          start: d.start,
          end: d.end,
          isAvailable: !!d.isAvailable,
        };
      }

      await axiosClient.patch('/healthcare-workers/me/working-hours', {
        workingHours: cleanSchedule,
      });
      toast.success('Availability updated! Patients will see your new schedule immediately.');
    } catch (error: any) {
      console.error('Save error:', error?.response?.data || error?.message);
      toast.error(error?.response?.data?.message || 'Failed to update availability');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin text-mamacare-dark" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Availability</h1>
          <p className="text-sm text-gray-500 mt-1">
            Set your working hours so patients know when to book you.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving || hasErrors}
          className="bg-mamacare-dark text-white px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />} Save Changes
        </button>
      </div>

      {hasErrors && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
          <AlertCircle size={18} />
          Some days have invalid hours. End time must be after start time.
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
        {daysOfWeek.map((day) => {
          const dayData = workingHours[day] || { start: '09:00', end: '17:00', isAvailable: false };
          const isActive = dayData.isAvailable;
          const err = errors[day];

          return (
            <div
              key={day}
              className={`flex flex-col md:flex-row md:items-center justify-between p-4 rounded-xl border transition-colors ${
                !isActive
                  ? 'border-gray-100 bg-gray-50'
                  : err
                  ? 'border-red-300 bg-red-50/40'
                  : 'border-mamacare-dark/30 bg-mamacare-bg/50'
              }`}
            >
              <div className="flex items-center gap-4 mb-4 md:mb-0">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => handleUpdate(day, 'isAvailable', e.target.checked)}
                  className="w-5 h-5 text-mamacare-dark rounded focus:ring-mamacare-dark cursor-pointer"
                />
                <span
                  className={`font-semibold capitalize w-24 ${
                    isActive ? 'text-gray-900' : 'text-gray-400'
                  }`}
                >
                  {day}
                </span>
                {err && <span className="text-xs text-red-600 font-medium">{err}</span>}
              </div>

              {isActive && (
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-gray-400" />
                  <input
                    type="time"
                    value={dayData.start || '09:00'}
                    onChange={(e) => handleUpdate(day, 'start', e.target.value)}
                    className={`px-3 py-2 border rounded-lg text-sm bg-white focus:ring-2 outline-none ${
                      err
                        ? 'border-red-300 focus:ring-red-400'
                        : 'border-gray-200 focus:ring-mamacare-dark'
                    }`}
                  />
                  <span className="text-gray-500 text-sm">to</span>
                  <input
                    type="time"
                    value={dayData.end || '17:00'}
                    onChange={(e) => handleUpdate(day, 'end', e.target.value)}
                    className={`px-3 py-2 border rounded-lg text-sm bg-white focus:ring-2 outline-none ${
                      err
                        ? 'border-red-300 focus:ring-red-400'
                        : 'border-gray-200 focus:ring-mamacare-dark'
                    }`}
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