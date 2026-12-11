import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Users, Calendar, Plus, Loader2, CheckCircle2, X, UserMinus, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../api/axiosClient';

type Tab = 'overview' | 'staff' | 'appointments';

export default function FacilityDashboard() {
  const location = useLocation();
  
  // 1. Determine current tab based on URL
  let initialTab: Tab = 'overview';
  if (location.pathname.includes('staff')) initialTab = 'staff';
  if (location.pathname.includes('appointments')) initialTab = 'appointments';

  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  
  // State
  const [workers, setWorkers] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Modal State
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [workerForm, setWorkerForm] = useState({
    fullName: '', email: '', phone: '', password: '', professionalRole: 'DOCTOR'
  });

  // Sync tab with URL
  useEffect(() => {
    if (location.pathname.includes('staff')) setActiveTab('staff');
    else if (location.pathname.includes('appointments')) setActiveTab('appointments');
    else setActiveTab('overview');
  }, [location.pathname]);

  // Fetch facility data
  useEffect(() => {
    fetchFacilityData();
  }, []);

  const fetchFacilityData = async () => {
    setIsLoading(true);
    try {
      // In a real scenario, these endpoints filter by the Facility Admin's facility ID automatically based on their token
      const [workersRes, aptsRes] = await Promise.allSettled([
        axiosClient.get('/facilities/my-workers'),
        axiosClient.get('/facilities/my-appointments')
      ]);

      if (workersRes.status === 'fulfilled') setWorkers(workersRes.value.data.workers || []);
      if (aptsRes.status === 'fulfilled') setAppointments(aptsRes.value.data.appointments || []);
      
    } catch (error) {
      console.error('Failed to fetch facility data', error);
    } finally {
      setIsLoading(false);
    }
  };

  // --- STAFF MANAGEMENT ---
  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await axiosClient.post('/facilities/workers', workerForm);
      toast.success('Healthcare worker onboarded successfully!');
      setIsWorkerModalOpen(false);
      setWorkerForm({ fullName: '', email: '', phone: '', password: '', professionalRole: 'DOCTOR' });
      fetchFacilityData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to onboard worker');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveWorker = async (id: string, name: string) => {
    toast(`Deactivate Dr. ${name}? They will lose access to the platform immediately.`, {
      action: {
        label: "Deactivate",
        onClick: async () => {
          try {
            await axiosClient.patch(`/facilities/workers/${id}/deactivate`);
            toast.success('Worker deactivated');
            fetchFacilityData(); // Refresh list
          } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to deactivate worker');
          }
        }
      }
    });
  };

  // --- APPOINTMENTS ---
  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PENDING: 'bg-orange-100 text-orange-700',
      ACCEPTED: 'bg-green-100 text-green-700',
      REJECTED: 'bg-red-100 text-red-700',
      ATTENDED: 'bg-blue-100 text-blue-700',
      MISSED: 'bg-gray-100 text-gray-700',
      CANCELLED: 'bg-gray-100 text-gray-700',
    };
    return <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${styles[status] || 'bg-gray-100'}`}>{status}</span>;
  };

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">Facility Admin Portal</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your staff and monitor appointments.</p>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center text-blue-500">
              <Users size={28} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Total Active Staff</p>
              <p className="text-3xl font-bold text-gray-900">{isLoading ? '-' : workers.length}</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center text-green-500">
              <Calendar size={28} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Total Appointments</p>
              <p className="text-3xl font-bold text-gray-900">{isLoading ? '-' : appointments.length}</p>
            </div>
          </div>
        </div>
      )}

      {/* STAFF TAB */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setIsWorkerModalOpen(true)} className="bg-mamacare-dark text-white px-4 md:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 shadow-md">
              <Plus size={18} /> Onboard New Worker
            </button>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {isLoading ? <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 font-medium">Name</th>
                      <th className="px-6 py-4 font-medium">Role</th>
                      <th className="px-6 py-4 font-medium">Status</th>
                      <th className="px-6 py-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {workers.map((w: any) => (
                      <tr key={w._id} className="hover:bg-gray-50/50">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-gray-800">{w.user?.fullName}</p>
                          <p className="text-xs text-gray-500">{w.user?.email}</p>
                        </td>
                        <td className="px-6 py-4 text-gray-600">{w.professionalRole}</td>
                        <td className="px-6 py-4">
                          {w.isActive ? (
                            <span className="inline-flex items-center gap-1 text-green-600 font-medium text-xs"><CheckCircle2 size={14} /> Active</span>
                          ) : (
                            <span className="text-red-500 font-medium text-xs">Deactivated</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => handleRemoveWorker(w._id, w.user?.fullName)} 
                            className="text-red-400 hover:text-red-600 p-1 bg-red-50 hover:bg-red-100 rounded" 
                            title="Deactivate Worker"
                          >
                            <UserMinus size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {workers.length === 0 && <div className="p-12 text-center text-gray-400 text-sm">No workers onboarded yet.</div>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* APPOINTMENTS TAB */}
      {activeTab === 'appointments' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {isLoading ? <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 font-medium">Patient</th>
                    <th className="px-6 py-4 font-medium">Doctor</th>
                    <th className="px-6 py-4 font-medium">Date & Time</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {appointments.map((apt: any) => (
                    <tr key={apt._id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-4 font-medium text-gray-800">{apt.mother?.fullName || 'Unknown'}</td>
                      <td className="px-6 py-4 text-gray-600">Dr. {apt.healthcareWorker?.user?.fullName || 'Unknown'}</td>
                      <td className="px-6 py-4 text-gray-600">
                        {new Date(apt.scheduledAt).toLocaleDateString()} at {new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(apt.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {appointments.length === 0 && <div className="p-12 text-center text-gray-400 text-sm">No appointments booked yet.</div>}
            </div>
          )}
        </div>
      )}

      {/* ONBOARD WORKER MODAL */}
      {isWorkerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsWorkerModalOpen(false)}></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Onboard New Worker</h2>
              <button onClick={() => setIsWorkerModalOpen(false)} className="text-gray-400 hover:text-red-500"><X size={20} /></button>
            </div>
            
            <div className="bg-blue-50 border-l-4 border-blue-500 p-3 mb-4 text-xs text-blue-700 flex items-start gap-2">
              <ShieldAlert size={16} className="mt-0.5 shrink-0" />
              <p>You are creating a platform account for this worker. They will be strictly linked to your facility.</p>
            </div>

            <form onSubmit={handleAddWorker} className="space-y-4">
              <input type="text" placeholder="Full Name" value={workerForm.fullName} onChange={e => setWorkerForm({...workerForm, fullName: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              <input type="email" placeholder="Email Address" value={workerForm.email} onChange={e => setWorkerForm({...workerForm, email: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              <input type="text" placeholder="Phone Number" value={workerForm.phone} onChange={e => setWorkerForm({...workerForm, phone: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              <input type="password" placeholder="Temporary Password (min 8 chars)" value={workerForm.password} onChange={e => setWorkerForm({...workerForm, password: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Professional Role</label>
                <select value={workerForm.professionalRole} onChange={e => setWorkerForm({...workerForm, professionalRole: e.target.value})} className="w-full px-4 py-2 border rounded-lg bg-white">
                  <option value="DOCTOR">Doctor</option>
                  <option value="NURSE">Nurse</option>
                  <option value="MIDWIFE">Midwife</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              
              <button type="submit" disabled={isSubmitting} className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold mt-2 disabled:opacity-50">
                {isSubmitting ? 'Onboarding...' : 'Create Worker Account'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}