import { useState, useEffect } from 'react';
import { Users, Calendar, AlertTriangle, CheckCircle } from 'lucide-react';
import { getWorkerAppointments, getMyMothers } from '../api/appointments';
import { Link } from 'react-router-dom';

export default function OverviewPage() {
  const [stats, setStats] = useState({ mothers: 0, today: 0, missed: 0, pending: 0 });
  const [appointments, setAppointments] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [userName, setUserName] = useState('Doctor');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const userString = localStorage.getItem('mamacare_user');
    if (userString) {
      try {
        const user = JSON.parse(userString);
        const nameParts = user.fullName.split(' ');
        setUserName(nameParts[nameParts.length - 1]); 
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

        setStats({
          mothers: mothers.length || 0,
          today: todayApts.length,
          missed: apts.filter((a: any) => a.status === 'MISSED').length,
          pending: apts.filter((a: any) => a.status === 'REQUESTED').length,
        });
        setAppointments(apts.slice(0, 4));
        setPatients(mothers);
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
      
      {/* Header Title */}
      <div>
        <p className="text-xs text-gray-400 font-bold tracking-wider uppercase mb-1">Dashboard</p>
        <h1 className="text-3xl font-bold text-gray-900">{getGreeting()}, {userName} 👋</h1>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: Stats & Upcoming Appointments */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* 2x2 Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-10 h-10 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark mb-4">
                <Users size={20} />
              </div>
              <p className="text-sm font-medium text-gray-500">Total Mothers</p>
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
              <p className="text-sm font-medium text-gray-500">Missed Appointments</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '-' : stats.missed.toString().padStart(2, '0')}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 mb-4">
                <CheckCircle size={20} />
              </div>
              <p className="text-sm font-medium text-gray-500">Pending Follow-up</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '-' : stats.pending.toString().padStart(2, '0')}</p>
            </div>
          </div>

          {/* Upcoming Appointments */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 text-lg">Upcoming Appointments</h3>
              <Link to="/appointments" className="text-sm font-semibold text-mamacare-dark hover:underline">View all</Link>
            </div>
            
            {appointments.length === 0 ? (
              <div className="py-8 text-center text-gray-400 text-sm">No upcoming appointments</div>
            ) : (
              <div className="space-y-3">
                {appointments.map((apt, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark font-bold text-xs">
                        {apt.mother?.fullName?.charAt(0) || 'M'}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{apt.mother?.fullName || 'Unknown'}</p>
                        <p className="text-xs text-gray-500">{apt.reason}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-800">{new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}</p>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${apt.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                        {apt.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* MIDDLE COLUMN: Doctor's Schedule & Follow-ups */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Doctor's Schedule */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 text-lg">Doctor's Schedule</h3>
            </div>
            <div className="space-y-3">
              {[
                { name: "Dr. Wale Dennis", status: "Available", color: "bg-green-100 text-green-700" },
                { name: "Dr. Joyce Ameh", status: "Available", color: "bg-green-100 text-green-700" },
                { name: "Dr. Maryann Edoh", status: "Available", color: "bg-green-100 text-green-700" },
                { name: "Dr. Raymond Nick", status: "Unavailable", color: "bg-gray-100 text-gray-600" }
              ].map((doc, i) => (
                <div key={i} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <span className="text-sm font-medium text-gray-800">{doc.name}</span>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${doc.color}`}>{doc.status}</span>
                </div>
              ))}
            </div>
            <button className="w-full text-center text-sm font-semibold text-mamacare-dark mt-4 hover:underline">See all schedule</button>
          </div>

          {/* Follow-up Overview */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h3 className="font-bold text-gray-800 text-lg mb-4">Follow-up Overview</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                <p className="text-sm font-medium text-gray-700">Follow-ups due today</p>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-gray-800">03</span>
                  <span className="w-2.5 h-2.5 bg-yellow-400 rounded-full"></span>
                </div>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                <p className="text-sm font-medium text-gray-700">Overdue follow-ups</p>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-gray-800">02</span>
                  <span className="w-2.5 h-2.5 bg-red-500 rounded-full"></span>
                </div>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                <p className="text-sm font-medium text-gray-700">Completed follow-ups</p>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-gray-800">05</span>
                  <span className="w-2.5 h-2.5 bg-green-500 rounded-full"></span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Patients Directory */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 min-h-[400px] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 text-lg">Patients Directory</h3>
              <button className="text-sm font-semibold text-mamacare-dark hover:underline">View all</button>
            </div>
            
            {patients.length === 0 ? (
              <div className="flex-1 flex items-center justify-center">
                <p className="text-gray-400 text-sm">No patients found</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                <table className="w-full text-left text-sm">
                  <thead className="text-gray-400 text-xs uppercase font-semibold bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 rounded-tl-lg">Mother</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3 rounded-tr-lg">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {patients.map((pt, i) => (
                      <tr key={i} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark font-bold text-xs">
                            {pt.fullName?.charAt(0)}
                          </div>
                          <span className="font-medium text-gray-800">{pt.fullName}</span>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{pt.phone || 'N/A'}</td>
                        <td className="px-4 py-3">
                          <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-1 rounded-md">Active</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}