import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Building2, Stethoscope, Plus, Loader2, CheckCircle2, Activity, X, Pencil, Trash2, Users } from 'lucide-react';
import { 
  getFacilities, createFacility, updateFacility, deleteFacility,
  getHealthcareWorkers, updateWorker, deleteWorker,
  getAllMothers, assignMotherToFacility, registerPatient, deleteMother,
  registerAndOnboardWorker 
} from '../api/admin';

export default function AdminDashboard() {
  const location = useLocation();

  let initialTab: 'overview' | 'facilities' | 'workers' | 'patients' = 'overview';
  if (location.pathname.includes('facilities')) initialTab = 'facilities';
  if (location.pathname.includes('workers')) initialTab = 'workers';
  if (location.pathname.includes('patients')) initialTab = 'patients';

  const [activeTab, setActiveTab] = useState<'overview' | 'facilities' | 'workers' | 'patients'>(initialTab);
  
  // Initialize with empty arrays to prevent .map() crashes
  const [facilities, setFacilities] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [mothers, setMothers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [isFacilityModalOpen, setIsFacilityModalOpen] = useState(false);
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Editing States
  const [editingFacilityId, setEditingFacilityId] = useState<string | null>(null);
  const [editingWorkerId, setEditingWorkerId] = useState<string | null>(null);

  // Forms
  const [facilityForm, setFacilityForm] = useState({ name: '', facilityType: 'HOSPITAL', address: { city: '', lga: '', state: '' }, phone: '', email: '' });
  const [workerForm, setWorkerForm] = useState({ fullName: '', email: '', phone: '', password: '', facilityId: '', professionalRole: 'DOCTOR' });
  const [patientForm, setPatientForm] = useState({ fullName: '', email: '', phone: '', password: '', facilityId: '' });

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
        getAllMothers()
      ]);

      // Safely extract arrays and fall back to [] if data is missing
      const facData = results[0].status === 'fulfilled' ? results[0].value : {};
      setFacilities(Array.isArray(facData) ? facData : (facData.facilities || facData.data || []));

      const workData = results[1].status === 'fulfilled' ? results[1].value : {};
      setWorkers(Array.isArray(workData) ? workData : (workData.workers || workData.data || []));

      const motherData = results[2].status === 'fulfilled' ? results[2].value : {};
      setMothers(Array.isArray(motherData) ? motherData : (motherData.mothers || motherData.data || []));

    } catch (error) {
      console.error("Failed to fetch data", error);
    } finally {
      setIsLoading(false);
    }
  };

  // ... (Keep all the handleDelete, handleSave, handleCreate functions exactly as they are in your current file)
  
  const handleDeleteFacility = async (id: string) => {
    if (window.confirm("Deactivate this facility?")) {
      try { await deleteFacility(id); fetchData(); } catch (e: any) { alert("Failed to delete"); }
    }
  };
  const handleDeleteWorker = async (id: string) => {
    if (window.confirm("Delete this worker profile permanently?")) {
      try { await deleteWorker(id); fetchData(); } catch (e: any) { alert("Failed to delete"); }
    }
  };
  const handleDeleteMother = async (id: string) => {
    if (window.confirm("Delete this patient permanently?")) {
      try { await deleteMother(id); fetchData(); } catch (e: any) { alert("Failed to delete"); }
    }
  };

  const openFacilityModal = (facility?: any) => {
    if (facility) {
      setEditingFacilityId(facility._id);
      setFacilityForm({ name: facility.name, facilityType: facility.facilityType, address: { city: facility.address?.city || '', lga: facility.address?.lga || '', state: facility.address?.state || '' }, phone: facility.phone, email: facility.email || '' });
    } else {
      setEditingFacilityId(null);
      setFacilityForm({ name: '', facilityType: 'HOSPITAL', address: { city: '', lga: '', state: '' }, phone: '', email: '' });
    }
    setIsFacilityModalOpen(true);
  };

  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingFacilityId) await updateFacility(editingFacilityId, facilityForm);
      else await createFacility(facilityForm);
      setIsFacilityModalOpen(false);
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to save facility");
    } finally { setIsSubmitting(false); }
  };

  const openWorkerModal = (worker?: any) => {
    if (worker) {
      setEditingWorkerId(worker._id);
      setWorkerForm({ fullName: worker.user?.fullName || '', email: worker.user?.email || '', phone: worker.user?.phone || '', password: '', facilityId: worker.facility?._id || '', professionalRole: worker.professionalRole || 'DOCTOR' });
    } else {
      setEditingWorkerId(null);
      setWorkerForm({ fullName: '', email: '', phone: '', password: '', facilityId: '', professionalRole: 'DOCTOR' });
    }
    setIsWorkerModalOpen(true);
  };

  const handleSaveWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingWorkerId) await updateWorker(editingWorkerId, { facilityId: workerForm.facilityId, professionalRole: workerForm.professionalRole });
      else await registerAndOnboardWorker(workerForm);
      setIsWorkerModalOpen(false);
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to save worker");
    } finally { setIsSubmitting(false); }
  };

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await registerPatient(patientForm);
      setPatientForm({ fullName: '', email: '', phone: '', password: '', facilityId: '' });
      setIsPatientModalOpen(false);
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to register patient");
    } finally { setIsSubmitting(false); }
  };

  const handleAssignFacility = async (motherId: string, facilityId: string) => {
    if (!facilityId) return;
    try { await assignMotherToFacility(motherId, facilityId); fetchData(); } catch (e: any) { alert("Failed to assign facility"); }
  };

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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
          <div className="bg-mamacare-dark p-6 rounded-2xl shadow-md text-white">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-white mb-4"><Activity size={24} /></div>
            <p className="text-sm font-medium opacity-80">System Status</p>
            <p className="text-xl font-bold mt-1 flex items-center gap-2"><span className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></span> Operational</p>
          </div>
        </div>
      )}

      {/* FACILITIES TAB */}
      {activeTab === 'facilities' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => openFacilityModal()} className="bg-mamacare-dark text-white px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 shadow-md">
              <Plus size={18} /> Add Facility
            </button>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {isLoading ? <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div> : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 font-medium">Facility Name</th>
                    <th className="px-6 py-4 font-medium">Type</th>
                    <th className="px-6 py-4 font-medium">Location</th>
                    <th className="px-6 py-4 font-medium">Phone</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {facilities.map(f => (
                    <tr key={f._id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-4 font-medium text-gray-800">{f.name}</td>
                      <td className="px-6 py-4 text-gray-600">{f.facilityType}</td>
                      <td className="px-6 py-4 text-gray-600">{f.address?.city}, {f.address?.state}</td>
                      <td className="px-6 py-4 text-gray-600">{f.phone}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openFacilityModal(f)} className="text-gray-400 hover:text-blue-500 p-1"><Pencil size={18} /></button>
                          <button onClick={() => handleDeleteFacility(f._id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={18} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {!isLoading && facilities.length === 0 && <div className="p-12 text-center text-gray-400 text-sm">No facilities found.</div>}
          </div>
        </div>
      )}

      {/* WORKERS TAB */}
      {activeTab === 'workers' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => openWorkerModal()} className="bg-mamacare-dark text-white px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 shadow-md">
              <Plus size={18} /> Register & Onboard Worker
            </button>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {isLoading ? <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div> : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 font-medium">Worker Name</th>
                    <th className="px-6 py-4 font-medium">Role</th>
                    <th className="px-6 py-4 font-medium">Facility</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {workers.map(w => (
                    <tr key={w._id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-4 font-medium text-gray-800">{w.user?.fullName || 'Unknown'}</td>
                      <td className="px-6 py-4 text-gray-600">{w.professionalRole}</td>
                      <td className="px-6 py-4 text-gray-600">{w.facility?.name || 'N/A'}</td>
                      <td className="px-6 py-4">
                        {w.isVerified ? <span className="flex items-center gap-1 text-green-600 font-medium text-xs"><CheckCircle2 size={14} /> Verified</span> : <span className="text-orange-500 font-medium text-xs">Pending</span>}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openWorkerModal(w)} className="text-gray-400 hover:text-blue-500 p-1"><Pencil size={18} /></button>
                          <button onClick={() => handleDeleteWorker(w._id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={18} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {!isLoading && workers.length === 0 && <div className="p-12 text-center text-gray-400 text-sm">No workers found.</div>}
          </div>
        </div>
      )}

      {/* PATIENTS TAB */}
      {activeTab === 'patients' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setIsPatientModalOpen(true)} className="bg-mamacare-dark text-white px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 shadow-md">
              <Plus size={18} /> Register Patient
            </button>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {isLoading ? <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div> : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 font-medium">Patient Name</th>
                    <th className="px-6 py-4 font-medium">Email</th>
                    <th className="px-6 py-4 font-medium">Current Facility</th>
                    <th className="px-6 py-4 font-medium">Assign Facility</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {mothers.map(m => (
                    <tr key={m._id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-4 font-medium text-gray-800 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark font-bold text-xs">
                          {m.fullName?.charAt(0) || 'M'}
                        </div>
                        {m.fullName}
                      </td>
                      <td className="px-6 py-4 text-gray-600">{m.email}</td>
                      <td className="px-6 py-4">
                        {m.facility ? <span className="bg-green-100 text-green-700 px-2 py-1 rounded-md text-xs font-semibold">{m.facility.name}</span> : <span className="bg-red-100 text-red-700 px-2 py-1 rounded-md text-xs font-semibold">Unassigned</span>}
                      </td>
                      <td className="px-6 py-4">
                        <select onChange={(e) => handleAssignFacility(m._id, e.target.value)} value={m.facility?._id || ""} className="px-3 py-2 border rounded-lg text-sm bg-white w-full max-w-xs">
                          <option value="" disabled>Select Facility...</option>
                          {facilities.map(f => <option key={f._id} value={f._id}>{f.name}</option>)}
                        </select>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => handleDeleteMother(m._id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={18} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {!isLoading && mothers.length === 0 && <div className="p-12 text-center text-gray-400 text-sm">No mothers registered yet.</div>}
          </div>
        </div>
      )}

      {/* ... (Keep the 3 Modals: Facility, Worker, Patient) ... */}
      
      {/* FACILITY MODAL */}
      {isFacilityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsFacilityModalOpen(false)}></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">{editingFacilityId ? 'Edit Facility' : 'Add New Facility'}</h2>
              <button onClick={() => setIsFacilityModalOpen(false)} className="text-gray-400 hover:text-red-500"><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveFacility} className="space-y-4">
              <input type="text" placeholder="Facility Name" value={facilityForm.name} onChange={e => setFacilityForm({...facilityForm, name: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              <select value={facilityForm.facilityType} onChange={e => setFacilityForm({...facilityForm, facilityType: e.target.value})} className="w-full px-4 py-2 border rounded-lg bg-white">
                <option value="HOSPITAL">Hospital</option>
                <option value="CLINIC">Clinic</option>
                <option value="MATERNITY_HOME">Maternity Home</option>
              </select>
              <div className="grid grid-cols-2 gap-4">
                <input type="text" placeholder="City" value={facilityForm.address.city} onChange={e => setFacilityForm({...facilityForm, address: {...facilityForm.address, city: e.target.value}})} className="w-full px-4 py-2 border rounded-lg" required />
                <input type="text" placeholder="State" value={facilityForm.address.state} onChange={e => setFacilityForm({...facilityForm, address: {...facilityForm.address, state: e.target.value}})} className="w-full px-4 py-2 border rounded-lg" required />
              </div>
              <input type="text" placeholder="LGA" value={facilityForm.address.lga} onChange={e => setFacilityForm({...facilityForm, address: {...facilityForm.address, lga: e.target.value}})} className="w-full px-4 py-2 border rounded-lg" required />
              <input type="text" placeholder="Phone" value={facilityForm.phone} onChange={e => setFacilityForm({...facilityForm, phone: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              <input type="email" placeholder="Email" value={facilityForm.email} onChange={e => setFacilityForm({...facilityForm, email: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              <button type="submit" disabled={isSubmitting} className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold">
                {isSubmitting ? 'Saving...' : (editingFacilityId ? 'Update Facility' : 'Create Facility')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* WORKER MODAL */}
      {isWorkerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsWorkerModalOpen(false)}></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">{editingWorkerId ? 'Edit Worker Profile' : 'Register & Onboard Worker'}</h2>
              <button onClick={() => setIsWorkerModalOpen(false)} className="text-gray-400 hover:text-red-500"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSaveWorker} className="space-y-4">
              <input type="text" placeholder="Full Name" value={workerForm.fullName} onChange={e => setWorkerForm({...workerForm, fullName: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required disabled={!!editingWorkerId} />
              <input type="email" placeholder="Email" value={workerForm.email} onChange={e => setWorkerForm({...workerForm, email: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required disabled={!!editingWorkerId} />
              <input type="text" placeholder="Phone Number" value={workerForm.phone} onChange={e => setWorkerForm({...workerForm, phone: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required disabled={!!editingWorkerId} />
              {!editingWorkerId && (
                <input type="password" placeholder="Password (min 8 chars)" value={workerForm.password} onChange={e => setWorkerForm({...workerForm, password: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              )}

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Assign to Facility</label>
                <select value={workerForm.facilityId} onChange={e => setWorkerForm({...workerForm, facilityId: e.target.value})} className="w-full px-4 py-2 border rounded-lg bg-white" required>
                  <option value="">Select a facility...</option>
                  {facilities.map(f => <option key={f._id} value={f._id}>{f.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Professional Role</label>
                <select value={workerForm.professionalRole} onChange={e => setWorkerForm({...workerForm, professionalRole: e.target.value})} className="w-full px-4 py-2 border rounded-lg bg-white">
                  <option value="DOCTOR">Doctor</option>
                  <option value="NURSE">Nurse</option>
                  <option value="MIDWIFE">Midwife</option>
                </select>
              </div>

              <button type="submit" disabled={isSubmitting} className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold mt-2">
                {isSubmitting ? 'Processing...' : (editingWorkerId ? 'Update Profile' : 'Register & Onboard')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PATIENT MODAL */}
      {isPatientModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsPatientModalOpen(false)}></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Register New Patient</h2>
              <button onClick={() => setIsPatientModalOpen(false)} className="text-gray-400 hover:text-red-500"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreatePatient} className="space-y-4">
              <input type="text" placeholder="Full Name" value={patientForm.fullName} onChange={e => setPatientForm({...patientForm, fullName: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              <input type="email" placeholder="Email" value={patientForm.email} onChange={e => setPatientForm({...patientForm, email: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              <input type="text" placeholder="Phone Number" value={patientForm.phone} onChange={e => setPatientForm({...patientForm, phone: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              <input type="password" placeholder="Password (min 8 chars)" value={patientForm.password} onChange={e => setPatientForm({...patientForm, password: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Assign to Facility *</label>
                <select value={patientForm.facilityId} onChange={e => setPatientForm({...patientForm, facilityId: e.target.value})} className="w-full px-4 py-2 border rounded-lg bg-white" required>
                  <option value="">Select a facility...</option>
                  {facilities.map(f => <option key={f._id} value={f._id}>{f.name}</option>)}
                </select>
              </div>
              <button type="submit" disabled={isSubmitting} className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold">
                {isSubmitting ? 'Registering...' : 'Register Patient'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}