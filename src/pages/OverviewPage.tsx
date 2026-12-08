import { useState, useEffect } from 'react';
import { Users, Calendar, AlertTriangle, CheckCircle } from 'lucide-react';
import { getWorkerAppointments, getMyMothers } from '../api/appointments';
import { Link } from 'react-router-dom';

export default function OverviewPage() {
  const [stats, setStats] = useState({ mothers: 0, today: 0, missed: 0, pending: 0 });
  const [appointments, setAppointments] = useState<any[]>([]);
  const [, setPatients] = useState<any[]>([]);
  const [userName, setUserName] = useState('Doctor');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const userString = localStorage.getItem('mamacare_user');
    if (userString) {
      try {
        const user = JSON.parse(userString);
        setUserName(user.fullName.split(' ').pop()); 
      } catch (e) {}
    }

    const fetchData = async () => {
      try {
        const aptData = await getWorkerAppointments();
        const mothersData = await getMyMothers();
        const apts = aptData.appointments || [];
        const mothers = mothersData.mothers || [];
        
        const todayStr = new Date().toISOString().split('T')[0];
        const todayApts = apts.filter((a: any) => a.scheduledAt.startsWith(todayStr));

        // UPDATED TO NEW STATUSES
        setStats({
          mothers: mothers.length || 0,
          today: todayApts.length,
          missed: apts.filter((a: any) => a.status === 'MISSED').length,
          pending: apts.filter((a: any) => a.status === 'PENDING').length,
        });
        setAppointments(apts.slice(0, 4));
        setPatients(mothers.slice(0, 5));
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
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div>
        <p className="text-xs text-gray-400 font-bold tracking-wider uppercase mb-1">Dashboard</p>
        <h1 className="text-3xl font-bold text-gray-900">{getGreeting()}, {userName} 👋</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Stats */}
        <div className="lg:col-span-4 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-10 h-10 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark mb-4">
                <Users size={20} />
              </div>
              <p className="text-sm font-medium text-gray-500">Total Patients</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '-' : stats.mothers}</p>
            </div>
            
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-10 h-10 rounded-full bg-mamacare-light/20 flex items-center justify-center text-mamacare-light mb-4">
                <Calendar size={20} />
              </div>
              <p className="text-sm font-medium text-gray-500">Appointments Today</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '-' : stats.today}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-500 mb-4">
                <AlertTriangle size={20} />
              </div>
              <p className="text-sm font-medium text-gray-500">Missed</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '-' : stats.missed.toString().padStart(2, '0')}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 mb-4">
                <CheckCircle size={20} />
              </div>
              <p className="text-sm font-medium text-gray-500">Pending Requests</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '-' : stats.pending.toString().padStart(2, '0')}</p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Upcoming Appointments */}
        <div className="lg:col-span-8">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 text-lg">Recent Appointments</h3>
              <Link to="/doctor/appointments" className="text-sm font-semibold text-mamacare-dark hover:underline">View all</Link>
            </div>
            
            {isLoading ? (
              <div className="py-8 text-center text-gray-400 text-sm">Loading...</div>
            ) : appointments.length === 0 ? (
              <div className="py-8 text-center text-gray-400 text-sm">No appointments found</div>
            ) : (
              <div className="space-y-3">
                {appointments.map((apt, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark font-bold text-xs">
                        {apt.mother?.fullName?.charAt(0) || 'P'}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{apt.mother?.fullName || 'Unknown'}</p>
                        <p className="text-xs text-gray-500">{apt.reason}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-800">{new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}</p>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${
                        apt.status === 'ACCEPTED' ? 'bg-green-100 text-green-700' : 
                        apt.status === 'PENDING' ? 'bg-orange-100 text-orange-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {apt.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}