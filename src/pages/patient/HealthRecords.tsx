import { useEffect, useState } from 'react';
import { Calendar, HeartPulse, User } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

type OnboardingData = {
  fullName?: string;
  dateOfBirth?: string;
  age?: number | string;
  phone?: string;
  location?: string;
  maternalStatus?: string;
  weeksPregnant?: number | string;
  hasPriorBirth?: boolean;
  lastBirthDate?: string;
  firstVisit?: string;
  preferredChannel?: string;
  healthTopics?: string[];
  completedAt?: string;
};

type MaternalRecord = {
  _id?: string;
  date?: string;
  createdAt?: string;
  gestationalAge?: string;
  bloodPressure?: string;
  weight?: string;
  temperature?: string;
  notes?: string;
  doctor?: { fullName?: string };
};

export default function HealthRecords() {
  const [records, setRecords] = useState<MaternalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [onboarding, setOnboarding] = useState<OnboardingData>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem('mamacare_onboarding_data');
      if (raw) setOnboarding(JSON.parse(raw));
    } catch {
      // ignore
    }

    axiosClient
      .get('/maternal-records/my-records')
      .then((res) => {
        const list = res.data?.records || res.data?.data || [];
        setRecords(Array.isArray(list) ? list : []);
      })
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, []);

  const latest = records[0];
  const nextVisit = (() => {
    try {
      return localStorage.getItem('mamacare_next_visit') || '';
    } catch {
      return '';
    }
  })();

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#004D40]">Health Records</h1>
        <p className="text-sm text-gray-500 mt-1">
          Your onboarding profile and clinical vitals recorded during appointments.
        </p>
      </div>

      {/* Onboarding Health Profile */}
      <div className="bg-white rounded-2xl border border-[#E6F4F1] p-6">
        <div className="flex items-center gap-2 mb-4">
          <User className="text-[#00765d]" size={20} />
          <h2 className="text-lg font-semibold text-[#004D40]">Onboarding Health Profile</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div className="bg-[#E6F4F1] rounded-xl p-3">
            <p className="text-xs text-gray-500">Full Name</p>
            <p className="font-semibold text-[#004D40]">{onboarding.fullName || '—'}</p>
          </div>
          <div className="bg-[#E6F4F1] rounded-xl p-3">
            <p className="text-xs text-gray-500">Date of Birth</p>
            <p className="font-semibold text-[#004D40]">
              {onboarding.dateOfBirth
                ? new Date(onboarding.dateOfBirth).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : '—'}
            </p>
          </div>
          <div className="bg-[#E6F4F1] rounded-xl p-3">
            <p className="text-xs text-gray-500">Age</p>
            <p className="font-semibold text-[#004D40]">
              {onboarding.age ? `${onboarding.age} years` : '—'}
            </p>
          </div>
          <div className="bg-[#E6F4F1] rounded-xl p-3">
            <p className="text-xs text-gray-500">Phone</p>
            <p className="font-semibold text-[#004D40]">{onboarding.phone || '—'}</p>
          </div>
          <div className="bg-[#E6F4F1] rounded-xl p-3">
            <p className="text-xs text-gray-500">Location / LGA</p>
            <p className="font-semibold text-[#004D40]">{onboarding.location || '—'}</p>
          </div>
          <div className="bg-[#E6F4F1] rounded-xl p-3">
            <p className="text-xs text-gray-500">Maternal Status</p>
            <p className="font-semibold text-[#004D40]">{onboarding.maternalStatus || '—'}</p>
          </div>
          <div className="bg-[#E6F4F1] rounded-xl p-3">
            <p className="text-xs text-gray-500">Weeks Pregnant</p>
            <p className="font-semibold text-[#004D40]">
              {onboarding.weeksPregnant ? `${onboarding.weeksPregnant} weeks` : '—'}
            </p>
          </div>
          <div className="bg-[#E6F4F1] rounded-xl p-3">
            <p className="text-xs text-gray-500">Preferred Channel</p>
            <p className="font-semibold text-[#004D40]">{onboarding.preferredChannel || '—'}</p>
          </div>
          <div className="bg-[#E6F4F1] rounded-xl p-3 sm:col-span-2">
            <p className="text-xs text-gray-500">Health Topics</p>
            <p className="font-semibold text-[#004D40]">
              {onboarding.healthTopics?.length ? onboarding.healthTopics.join(', ') : '—'}
            </p>
          </div>
        </div>

        <p className="text-xs text-gray-400 mt-4">
          Clinical vitals (blood pressure, weight, temperature) will be recorded when a doctor attends to you at an appointment.
        </p>
      </div>

      {/* Vitals from Doctor Appointments */}
      <div className="bg-white rounded-2xl border border-[#E6F4F1] p-6">
        <div className="flex items-center gap-2 mb-4">
          <HeartPulse className="text-[#00765d]" size={20} />
          <h2 className="text-lg font-semibold text-[#004D40]">Clinical Vitals & Visit Notes</h2>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500">Loading records...</p>
        ) : records.length === 0 ? (
          <div className="bg-[#FFF7F0] rounded-xl p-4 text-sm text-gray-600">
            No clinical vitals recorded yet. Once your doctor attends to you at an appointment, your BP, weight, and clinical notes will appear here.
          </div>
        ) : (
          <div className="space-y-4">
            {latest && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#E6F4F1] rounded-xl p-4">
                  <p className="text-xs text-gray-500">Blood Pressure</p>
                  <p className="text-lg font-bold text-[#004D40]">
                    {latest.bloodPressure || 'Not recorded'}
                  </p>
                </div>
                <div className="bg-[#E6F4F1] rounded-xl p-4">
                  <p className="text-xs text-gray-500">Weight</p>
                  <p className="text-lg font-bold text-[#004D40]">
                    {latest.weight || 'Not recorded'}
                  </p>
                </div>
                <div className="bg-[#E6F4F1] rounded-xl p-4">
                  <p className="text-xs text-gray-500">Gestational Age</p>
                  <p className="text-lg font-bold text-[#004D40]">
                    {latest.gestationalAge || 'Not recorded'}
                  </p>
                </div>
              </div>
            )}

            <div className="divide-y divide-gray-100">
              {records.map((r, idx) => (
                <div key={r._id || idx} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <div>
                    <p className="text-sm font-semibold text-[#004D40]">
                      {r.doctor?.fullName ? `Dr. ${r.doctor.fullName}` : 'Clinical Visit'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {r.date || r.createdAt ? new Date(r.date || r.createdAt || '').toLocaleDateString() : '—'}
                      {r.notes ? ` · ${r.notes}` : ''}
                    </p>
                  </div>
                  <span className="text-xs text-[#00765d] font-medium">
                    BP: {r.bloodPressure || '—'} · Weight: {r.weight || '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Next Visit */}
      <div className="bg-[#FFF7F0] rounded-2xl p-6 flex items-center gap-3">
        <Calendar className="text-[#E29A6A]" size={22} />
        <div>
          <p className="text-sm font-semibold text-[#004D40]">Next visit</p>
          <p className="text-sm text-gray-600">{nextVisit || 'No upcoming visit scheduled yet.'}</p>
        </div>
      </div>
    </div>
  );
}