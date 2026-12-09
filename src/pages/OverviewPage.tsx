import { useState, useEffect } from 'react';
import { Calendar, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { getWorkerAppointments } from '../api/appointments';
import { Link } from 'react-router-dom';

// Same calendar day in the user's LOCAL timezone (not UTC)
const isSameLocalDay = (dateStr: string, ref: Date) => {
  const d = new Date(dateStr);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
};

export default function OverviewPage() {
  const [stats, setStats] = useState({ today: 0, pending: 0, attended: 0, missed: 0 });
  const [todaySchedule, setTodaySchedule] = useState<any[]>([]);
  const [userName, setUserName] = useState('Doctor');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const userString = localStorage.getItem('mamacare_user');
    if (userString) {
      try {
        const user = JSON.parse(userString);
        setUserName((user.fullName || 'Doctor').split(' ').pop());
      } catch (e) {
        /* ignore */
      }
    }

    const fetchData = async () => {
      try {
        const data = await getWorkerAppointments();
        const apts = data.appointments || [];

        const now = new Date();

        // Today + ACCEPTED — compared in local timezone
        const todaysApts = apts
          .filter((a: any) => isSameLocalDay(a.scheduledAt, now) && a.status === 'ACCEPTED')
          .sort(
            (a: any, b: any) =>
              new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
          );

        setStats({
          today: todaysApts.length,
          pending: apts.filter((a: any) => a.status === 'PENDING').length,
          attended: apts.filter((a: any) => a.status === 'ATTENDED').length,
          missed: apts.filter((a: any) => a.status === 'MISSED').length,
        });

        setTodaySchedule(todaysApts);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          {getGreeting()}, Dr. {userName} 👋
        </h1>
        <p className="text-gray-500 mt-1">Here is your schedule for today.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 mb-4">
            <Calendar size={20} />
          </div>
          <p className="text-sm font-medium text-gray-500">Today's Appointments</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {isLoading ? '-' : stats.today}
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 mb-4">
            <Clock size={20} />
          </div>
          <p className="text-sm font-medium text-gray-500">Pending Requests</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {isLoading ? '-' : stats.pending}
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-500 mb-4">
            <CheckCircle size={20} />
          </div>
          <p className="text-sm font-medium text-gray-500">Total Attended</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {isLoading ? '-' : stats.attended}
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-500 mb-4">
            <AlertTriangle size={20} />
          </div>
          <p className="text-sm font-medium text-gray-500">Total Missed</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {isLoading ? '-' : stats.missed}
          </p>
        </div>
      </div>

      {/* Today's Schedule */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-gray-800 text-lg">Today's Schedule</h3>
          <Link
            to="/doctor/appointments"
            className="text-sm font-semibold text-mamacare-dark hover:underline"
          >
            Manage All
          </Link>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-gray-400">Loading schedule...</div>
        ) : todaySchedule.length === 0 ? (
          <div className="py-8 text-center text-gray-400 text-sm">
            No appointments scheduled for today.
          </div>
        ) : (
          <div className="space-y-3">
            {todaySchedule.map((apt, i) => (
              <div
                key={i}
                className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white rounded-lg flex flex-col items-center justify-center border border-gray-200">
                    <span className="text-xs text-gray-500">Time</span>
                    <span className="text-sm font-bold text-mamacare-dark">
                      {new Date(apt.scheduledAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{apt.mother?.fullName}</p>
                    <p className="text-sm text-gray-500">{apt.reason}</p>
                  </div>
                </div>
                <div className="mt-3 md:mt-0">
                  <Link
                    to="/doctor/appointments"
                    className="text-xs bg-mamacare-dark text-white px-4 py-2 rounded-lg font-medium hover:bg-mamacare-dark/90"
                  >
                    Update Status
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}