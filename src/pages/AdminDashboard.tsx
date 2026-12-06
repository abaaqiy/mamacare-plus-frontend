import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Building2, Stethoscope, Loader2, CheckCircle2, X, Calendar, AlertTriangle } from 'lucide-react';
import { 
  getFacilities, 
  getHealthcareWorkers, 
  getAllMothers, 
  getAllAppointments // <-- Import new API
} from '../api/admin';

export default function AdminDashboard() {
  const location = useLocation();

  let initialTab: 'overview' | 'facilities' | 'workers' | 'patients' = 'overview';
  if (location.pathname.includes('facilities')) initialTab = 'facilities';
  if (location.pathname.includes('workers')) initialTab = 'workers';
  if (location.pathname.includes('patients')) initialTab = 'patients';

  const [activeTab, setActiveTab] = useState<'overview' | 'facilities' | 'workers' | 'patients'>(initialTab);
  
  const [facilities, setFacilities] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [, setMothers] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]); // <-- New State
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (location.pathname.includes('facilities')) setActiveTab('facilities');
    else if (location.pathname.includes('workers')) setActiveTab('workers');
    else if (location.pathname.includes('patients')) setActiveTab('patients');
    else setActiveTab('overview');
  }, [location.pathname]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const results = await Promise.allSettled([
        getFacilities(),
        getHealthcareWorkers(),
        getAllMothers(),
        getAllAppointments() // <-- Fetch system appointments
      ]);

      if (results[0].status === 'fulfilled') setFacilities(results[0].value.facilities || results[0].value.data || []);
      if (results[1].status === 'fulfilled') setWorkers(results[1].value.workers || results[1].value.data || []);
      if (results[2].status === 'fulfilled') setMothers(results[2].value.mothers || results[2].value.data || []);
      if (results[3].status === 'fulfilled') setAppointments(results[3].value.appointments || results[3].value.data || []);

    } catch (error) {
      console.error("Failed to fetch data", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate accurate stats
  const totalAppointments = appointments.length;
  const pendingAppointments = appointments.filter(a => a.status === 'REQUESTED').length;
  const confirmedAppointments = appointments.filter(a => a.status === 'CONFIRMED').length;
  const missedAppointments = appointments.filter(a => a.status === 'MISSED').length;

  // ... (Keep delete handlers, save handlers, etc.)

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Manage facilities, staff, and patients.</p>
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Main Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark mb-4"><Building2 size={24} /></div>
              <p className="text-sm font-medium text-gray-500">Total Facilities</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '-' : facilities.length}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-mamacare-light/20 flex items-center justify-center text-mamacare-light mb-4"><Stethoscope size={24} /></div>
              <p className="text-sm font-medium text-gray-500">Total Workers</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '-' : workers.length}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 mb-4"><Calendar size={24} /></div>
              <p className="text-sm font-medium text-gray-500">Total Appointments</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '-' : totalAppointments}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 mb-4"><AlertTriangle size={24} /></div>
              <p className="text-sm font-medium text-gray-500">Pending Approvals</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{isLoading ? '-' : pendingAppointments}</p>
            </div>
          </div>

          {/* Appointment Breakdown */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h3 className="font-bold text-gray-800 text-lg mb-4">Appointment Status Overview</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-green-50 border border-green-100 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-green-800">Confirmed</p>
                  <p className="text-2xl font-bold text-green-900">{confirmedAppointments}</p>
                </div>
                <CheckCircle2 className="text-green-500" size={32} />
              </div>
              <div className="bg-orange-50 border border-orange-100 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-orange-800">Pending</p>
                  <p className="text-2xl font-bold text-orange-900">{pendingAppointments}</p>
                </div>
                <Loader2 className="text-orange-500" size={32} />
              </div>
              <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-red-800">Missed</p>
                  <p className="text-2xl font-bold text-red-900">{missedAppointments}</p>
                </div>
                <X size={32} className="text-red-500" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ... (Keep the Facilities, Workers, and Patients tabs and modals) ... */}
    </div>
  );
}