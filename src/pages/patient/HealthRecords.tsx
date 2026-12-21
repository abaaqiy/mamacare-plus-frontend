import { useEffect, useState, useMemo } from 'react';
import { Calendar, HeartPulse, User, Clock } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

type OnboardingData = {
  fullName?: string;
  dateOfBirth?: string;
  age?: number | string;
  phone?: string;
  location?: string;
  maternalStatus?: string;
  weeksPregnant?: number | string;
  preferredChannel?: string;
  healthTopics?: string[];
};

type MaternalRecord = {
  _id?: string;
  createdAt?: string;
  date?: string;
  gestationalAge?: string;
  bloodPressure?: string;
  weight?: string | number;
  temperature?: string | number;
  fetalHeartRate?: string | number;
  clinicalNotes?: string;
  notes?: string;
  nextVisitDate?: string;
  healthcareWorker?: { user?: { fullName?: string } };
  doctor?: { fullName?: string };
};

type Appointment = {
  _id?: string;
  scheduledAt?: string;
  appointmentDate?: string;
  date?: string;
  status?: string;
  appointmentType?: string;
};

export default function HealthRecords() {
  const [records, setRecords] = useState<MaternalRecord[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [onboarding, setOnboarding] = useState<OnboardingData>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem('mamacare_onboarding_data');
      if (raw) setOnboarding(JSON.parse(raw));
    } catch {
      // ignore
    }

    Promise.allSettled([
      axiosClient.get('/maternal-records/my-records'),
      axiosClient.get('/appointments/my-appointments'),
    ]).then(([recRes, apptRes]) => {
      if (recRes.status === 'fulfilled') {
        const list = recRes.value.data?.records || recRes.value.data?.data || [];
        setRecords(Array.isArray(list) ? list : []);
      }
      if (apptRes.status === 'fulfilled') {
        const list = apptRes.value.data?.appointments || apptRes.value.data?.data || [];
        setAppointments(Array.isArray(list) ? list : []);
      }
      setLoading(false);
    });
  }, []);

  const latest = records[0];

  // Determine the next visit date:
  // 1) Latest record's nextVisitDate (if set by the doctor)
  // 2) Else, the soonest upcoming confirmed appointment
  const nextVisit = useMemo(() => {
    const withNextVisit = records.find(
      (r) => r.nextVisitDate && !isNaN(new Date(r.nextVisitDate).getTime())
    );
    if (withNextVisit?.nextVisitDate) {
      return {
        date: withNextVisit.nextVisitDate,
        label: 'Scheduled from your latest medical record',
      };
    }

    const upcoming = appointments
      .filter((a) => ['ACCEPTED', 'ASSIGNED'].includes(String(a.status)))
      .map((a) => a.scheduledAt || a.appointmentDate || a.date || '')
      .filter((d) => d && !isNaN(new Date(d).getTime()))
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

    if (upcoming[0]) {
      return {
        date: upcoming[0],
        label: 'From your upcoming appointment',
      };
    }

    return null;
  }, [records, appointments]);

  const formatDate = (val?: string) => {
    if (!val) return '—';
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    return d.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const doctorNameFor = (r: MaternalRecord) =>
    r.healthcareWorker?.user?.fullName || r.doctor?.fullName || 'Clinical Visit';

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#004D40]">Health Records</h1>
        <p className="text-sm text-gray-500 mt-1">
          Your onboarding profile and clinical vitals recorded during appointments.
        </p>
      </div>

      {/* NEXT VISIT — now derived from nextVisitDate / upcoming appointment */}
      <div className="bg-[#FFF7F0] rounded-2xl p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Calendar className="text-[#E29A6A]" size={22} />
          <div>
            <p className="text-sm font-semibold text-[#004D40]">Next visit</p>
            {nextVisit ? (
              <>
                <p className="text-sm text-gray-700 font-medium">{formatDate(nextVisit.date)}</p>
                <p className="text-xs text-gray-500 mt-0.5">{nextVisit.label}</p>
              </>
            ) : (
              <p className="text-sm text-gray-600">
                No upcoming visit scheduled yet.
              </p>
            )}
          </div>
        </div>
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
                    {latest.weight ? `${latest.weight} kg` : 'Not recorded'}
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
                <div
                  key={r._id || idx}
                  className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#004D40]">
                      {doctorNameFor(r)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {r.date || r.createdAt
                        ? new Date(r.date || r.createdAt || '').toLocaleDateString()
                        : '—'}
                      {(r.clinicalNotes || r.notes) ? ` · ${r.clinicalNotes || r.notes}` : ''}
                    </p>
                  </div>
                  <div className="text-xs text-[#00765d] font-medium flex items-center gap-3">
                    <span>BP: {r.bloodPressure || '—'}</span>
                    <span>Weight: {r.weight ? `${r.weight} kg` : '—'}</span>
                    {r.nextVisitDate && (
                      <span className="inline-flex items-center gap-1 text-[#E29A6A]">
                        <Clock size={12} /> Next: {new Date(r.nextVisitDate).toLocaleDateString('en-GB')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}