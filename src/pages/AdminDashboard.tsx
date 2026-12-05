import { useState, useEffect } from 'react';
import { Loader2, Building2, Stethoscope } from 'lucide-react';
import { getFacilities, createFacility, getHealthcareWorkers, createHealthcareWorker } from '../api/admin';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'facilities' | 'workers'>('facilities');
  
  const [facilities, setFacilities] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form States
  const [facilityForm, setFacilityForm] = useState({ 
    name: '', 
    facilityType: 'HOSPITAL',
    address: { city: '', lga: '', state: '' },
    phone: '', 
    email: '' 
  });
  
  // CHANGED: specialty -> professionalRole
  const [workerForm, setWorkerForm] = useState({ userId: '', facilityId: '', professionalRole: 'DOCTOR' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'facilities') {
        const data = await getFacilities();
        setFacilities(data.facilities || data.data || []);
      } else {
        const data = await getHealthcareWorkers();
        setWorkers(data.workers || data.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch data", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await createFacility(facilityForm);
      setFacilityForm({ name: '', facilityType: 'HOSPITAL', address: { city: '', lga: '', state: '' }, phone: '', email: '' });
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to create facility");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await createHealthcareWorker(workerForm);
      setWorkerForm({ userId: '', facilityId: '', professionalRole: 'DOCTOR' });
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to create worker");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Manage facilities and onboard healthcare workers.</p>
      </div>

      <div className="flex gap-4 border-b border-gray-200">
        <button 
          onClick={() => setActiveTab('facilities')}
          className={`pb-3 px-1 font-medium text-sm flex items-center gap-2 border-b-2 ${activeTab === 'facilities' ? 'border-mamacare-dark text-mamacare-dark' : 'border-transparent text-gray-500'}`}
        >
          <Building2 size={18} /> Facilities
        </button>
        <button 
          onClick={() => setActiveTab('workers')}
          className={`pb-3 px-1 font-medium text-sm flex items-center gap-2 border-b-2 ${activeTab === 'workers' ? 'border-mamacare-dark text-mamacare-dark' : 'border-transparent text-gray-500'}`}
        >
          <Stethoscope size={18} /> Healthcare Workers
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Form Column */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit">
          <h2 className="text-lg font-bold text-gray-800 mb-4">
            Add New {activeTab === 'facilities' ? 'Facility' : 'Worker Profile'}
          </h2>

          {activeTab === 'facilities' ? (
            <form onSubmit={handleCreateFacility} className="space-y-4">
              <input type="text" placeholder="Facility Name" value={facilityForm.name} onChange={e => setFacilityForm({...facilityForm, name: e.target.value})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" required />
              
              <select 
                value={facilityForm.facilityType} 
                onChange={e => setFacilityForm({...facilityForm, facilityType: e.target.value})} 
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none bg-white"
              >
                <option value="HOSPITAL">Hospital</option>
                <option value="CLINIC">Clinic</option>
                <option value="PRIMARY_HEALTHCARE_CENTRE">Primary Healthcare Centre</option>
                <option value="MATERNITY_HOME">Maternity Home</option>
                <option value="OTHER">Other</option>
              </select>

              <input type="text" placeholder="City" value={facilityForm.address.city} onChange={e => setFacilityForm({...facilityForm, address: {...facilityForm.address, city: e.target.value}})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" required />
              <input type="text" placeholder="LGA" value={facilityForm.address.lga} onChange={e => setFacilityForm({...facilityForm, address: {...facilityForm.address, lga: e.target.value}})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" required />
              <input type="text" placeholder="State" value={facilityForm.address.state} onChange={e => setFacilityForm({...facilityForm, address: {...facilityForm.address, state: e.target.value}})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" required />
              
              <input type="text" placeholder="Phone Number" value={facilityForm.phone} onChange={e => setFacilityForm({...facilityForm, phone: e.target.value})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" required />
              <input type="email" placeholder="Facility Email" value={facilityForm.email} onChange={e => setFacilityForm({...facilityForm, email: e.target.value})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" required />
              
              <button type="submit" disabled={isSubmitting} className="w-full bg-mamacare-dark text-white py-2 rounded-lg font-medium hover:bg-mamacare-dark/90">
                {isSubmitting ? 'Creating...' : 'Create Facility'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCreateWorker} className="space-y-4">
              <input type="text" placeholder="User ID (from Users collection)" value={workerForm.userId} onChange={e => setWorkerForm({...workerForm, userId: e.target.value})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" required />
              <input type="text" placeholder="Facility ID (from Facilities table)" value={workerForm.facilityId} onChange={e => setWorkerForm({...workerForm, facilityId: e.target.value})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none" required />
              
              {/* CHANGED: Professional Role Dropdown */}
              <select 
                value={workerForm.professionalRole} 
                onChange={e => setWorkerForm({...workerForm, professionalRole: e.target.value})} 
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-mamacare-dark outline-none bg-white"
              >
                <option value="DOCTOR">Doctor</option>
                <option value="NURSE">Nurse</option>
                <option value="MIDWIFE">Midwife</option>
                <option value="COMMUNITY_HEALTH_EXTENSION_WORKER">Community Health Extension Worker</option>
                <option value="OTHER">Other</option>
              </select>

              <button type="submit" disabled={isSubmitting} className="w-full bg-mamacare-dark text-white py-2 rounded-lg font-medium hover:bg-mamacare-dark/90">
                {isSubmitting ? 'Creating...' : 'Create Worker Profile'}
              </button>
            </form>
          )}
        </div>

        {/* Table Column */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {isLoading ? (
            <div className="p-12 flex justify-center text-mamacare-dark"><Loader2 className="animate-spin" /></div>
          ) : activeTab === 'facilities' ? (
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 text-sm border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 font-medium">Facility Name</th>
                  <th className="px-6 py-4 font-medium">Location</th>
                  <th className="px-6 py-4 font-medium">ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {facilities.map(f => (
                  <tr key={f._id}>
                    <td className="px-6 py-4 font-medium text-gray-800">{f.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{f.address?.city}, {f.address?.state}</td>
                    <td className="px-6 py-4 text-xs font-mono text-gray-400">{f._id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 text-sm border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 font-medium">Worker Name</th>
                  <th className="px-6 py-4 font-medium">Role</th>
                  <th className="px-6 py-4 font-medium">Verified</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {workers.map(w => (
                  <tr key={w._id}>
                    <td className="px-6 py-4 font-medium text-gray-800">{w.user?.fullName || 'Unknown'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{w.professionalRole}</td>
                    <td className="px-6 py-4 text-sm">{w.isVerified ? '✅ Yes' : '❌ No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {(activeTab === 'facilities' ? facilities : workers).length === 0 && !isLoading && (
            <div className="p-12 text-center text-gray-500">No records found. Create one using the form.</div>
          )}
        </div>
      </div>
    </div>
  );
}