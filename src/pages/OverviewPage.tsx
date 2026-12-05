import { useState, useEffect } from 'react';
import { getWorkerAppointments } from '../api/appointments';
import { getMyMothers } from '../api/appointments';

export default function OverviewPage() {
  const [stats, setStats] = useState({
    totalMothers: 0,
    upcomingAppointments: 0,
    pendingRequests: 0,
    missedFollowUps: 0
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Fetch real appointments
      const apptData = await getWorkerAppointments();
      const appointments = apptData.appointments || [];

      // Fetch real mothers
      const motherData = await getMyMothers();
      const mothers = motherData.mothers || motherData.data || [];

      // Calculate stats
      const pending = appointments.filter((a: any) => a.status === 'REQUESTED').length;
      const upcoming = appointments.filter((a: any) => a.status === 'CONFIRMED').length;
      const missed = appointments.filter((a: any) => a.status === 'MISSED').length;

      setStats({
        totalMothers: mothers.length,
        upcomingAppointments: upcoming,
        pendingRequests: pending,
        missedFollowUps: missed
      });
    } catch (error) {
      console.error("Failed to fetch stats", error);
    }
  };

  const statCards = [
    { label: 'Total Mothers', value: stats.totalMothers, color: 'bg-mamacare-dark' },
    { label: 'Upcoming Appointments', value: stats.upcomingAppointments, color: 'bg-mamacare-light' },
    { label: 'Pending Requests', value: stats.pendingRequests, color: 'bg-orange-400' },
    { label: 'Missed Follow-ups', value: stats.missedFollowUps, color: 'bg-red-400' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Good morning 👋</h1>
        <p className="text-gray-500 text-sm mt-1">Here is what's happening with your patients today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, idx) => (
          <div key={idx} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
            <span className="text-sm text-gray-500 font-medium">{stat.label}</span>
            <div className="flex items-end justify-between mt-4">
              <span className="text-3xl font-bold text-gray-800">{stat.value}</span>
              <div className={`w-10 h-10 ${stat.color} rounded-lg opacity-20`}></div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-96 flex items-center justify-center">
        <p className="text-gray-400">Calendar / Chart component goes here</p>
      </div>
    </div>
  );
}