import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Loader2, CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { getFacilities, getHealthcareWorkers, getAllMothers } from '../api/admin';

type Tab = 'overview' | 'facilities' | 'workers' | 'patients';

export default function AdminDashboard() {
  const location = useLocation();
  
  // --- SEARCH LOGIC ---
  const searchParams = new URLSearchParams(location.search);
  const searchQuery = (searchParams.get('search') || '').toLowerCase();

  let initialTab: Tab = 'overview';
  if (location.pathname.includes('facilities')) initialTab = 'facilities';
  if (location.pathname.includes('workers')) initialTab = 'workers';
  if (location.pathname.includes('patients')) initialTab = 'patients';

  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [mothers, setMothers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals state (Facility, Worker, Edit Worker, Patient) ...
  const [] = useState(false);
  const [] = useState(false);
  const [] = useState(false);
  const [] = useState(false);
  const [] = useState(false);
  const [] = useState<string | null>(null);
  const [] = useState<string | null>(null);

  // Forms ... (same as before)
  const [] = useState({ name: '', facilityType: 'HOSPITAL', address: { city: '', lga: '', state: '' }, phone: '', email: '' });
  const [] = useState({ fullName: '', email: '', phone: '', password: '', facilityId: '', professionalRole: 'DOCTOR' });
  const [] = useState({ fullName: '', phone: '', facilityId: '', professionalRole: 'DOCTOR', isVerified: true, availabilityStatus: 'AVAILABLE' });
  const [] = useState({ fullName: '', email: '', phone: '', password: '', facilityId: '' });

  useEffect(() => {
    if (location.pathname.includes('facilities')) setActiveTab('facilities');
    else if (location.pathname.includes('workers')) setActiveTab('workers');
    else if (location.pathname.includes('patients')) setActiveTab('patients');
    else setActiveTab('overview');
  }, [location.pathname]);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const results = await Promise.allSettled([getFacilities(), getHealthcareWorkers(), getAllMothers()]);
      const facData = results[0].status === 'fulfilled' ? results[0].value : {};
      setFacilities(Array.isArray(facData) ? facData : (facData.facilities || facData.data || []));
      const workData = results[1].status === 'fulfilled' ? results[1].value : {};
      setWorkers(Array.isArray(workData) ? workData : (workData.workers || workData.data || []));
      const motherData = results[2].status === 'fulfilled' ? results[2].value : {};
      setMothers(Array.isArray(motherData) ? motherData : (motherData.mothers || motherData.data || []));
    } catch (error) { console.error(error); } finally { setIsLoading(false); }
  };

  // Handlers (SaveFacility, Delete, Worker, Patient etc) ... (Same as before)
  // ... (omitted for brevity, keep your existing ones) ...


  // --- APPLYING SEARCH FILTERS ---
  const filteredFacilities = facilities.filter(f => (f.name || '').toLowerCase().includes(searchQuery) || (f.address?.city || '').toLowerCase().includes(searchQuery));
  const filteredWorkers = workers.filter(w => (w.user?.fullName || '').toLowerCase().includes(searchQuery) || (w.professionalRole || '').toLowerCase().includes(searchQuery));
  const filteredMothers = mothers.filter(m => (m.fullName || '').toLowerCase().includes(searchQuery) || (m.email || '').toLowerCase().includes(searchQuery));

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">Admin Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Manage facilities, staff, and patients.</p>
      </div>

      {/* SEARCH INDICATOR */}
      {searchQuery && activeTab !== 'overview' && (
        <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg text-sm font-medium flex justify-between items-center">
          <span>Showing results for "{searchQuery}"</span>
          <button onClick={() => window.history.replaceState({}, '', location.pathname)} className="text-xs underline">Clear</button>
        </div>
      )}

      {activeTab === 'overview' && ( /* Overview UI (unchanged) */ <div>...</div> )}

      {/* FACILITIES TAB */}
      {activeTab === 'facilities' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { /* open modal */ }} className="bg-mamacare-dark text-white px-4 md:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 shadow-md text-sm md:text-base"><Plus size={18} /> Add Facility</button>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {isLoading ? <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                    <tr><th className="px-4 md:px-6 py-4 font-medium">Facility</th><th className="px-4 md:px-6 py-4 font-medium">Type</th><th className="px-4 md:px-6 py-4 font-medium">Location</th><th className="px-4 md:px-6 py-4 font-medium">Phone</th><th className="px-4 md:px-6 py-4 font-medium text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredFacilities.map((f: any) => (
                      <tr key={f._id} className="hover:bg-gray-50/50">
                        <td className="px-4 md:px-6 py-4 font-medium text-gray-800">{f.name}</td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">{f.facilityType}</td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">{f.address?.city}, {f.address?.state}</td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">{f.phone}</td>
                        <td className="px-4 md:px-6 py-4 text-right whitespace-nowrap"><div className="flex justify-end gap-2"><button className="text-gray-400 hover:text-blue-500 p-1"><Pencil size={18} /></button><button className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={18} /></button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredFacilities.length === 0 && <div className="p-12 text-center text-gray-400 text-sm">No facilities found.</div>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* WORKERS TAB */}
      {activeTab === 'workers' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { /* open modal */ }} className="bg-mamacare-dark text-white px-4 md:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 shadow-md text-sm md:text-base"><Plus size={18} /> Register Worker</button>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {isLoading ? <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                    <tr><th className="px-4 md:px-6 py-4 font-medium">Worker</th><th className="px-4 md:px-6 py-4 font-medium">Role</th><th className="px-4 md:px-6 py-4 font-medium">Facility</th><th className="px-4 md:px-6 py-4 font-medium">Status</th><th className="px-4 md:px-6 py-4 font-medium text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredWorkers.map((w: any) => (
                      <tr key={w._id} className="hover:bg-gray-50/50">
                        <td className="px-4 md:px-6 py-4"><div><p className="font-medium text-gray-800">{w.user?.fullName || 'Unknown'}</p><p className="text-xs text-gray-500">{w.user?.email || '—'}</p></div></td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">{w.professionalRole}</td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">{w.facility?.name || 'N/A'}</td>
                        <td className="px-4 md:px-6 py-4">{w.isVerified ? <span className="inline-flex items-center gap-1 text-green-600 font-medium text-xs whitespace-nowrap"><CheckCircle2 size={14} /> Verified</span> : <span className="text-orange-500 font-medium text-xs">Pending</span>}</td>
                        <td className="px-4 md:px-6 py-4 text-right whitespace-nowrap"><div className="flex justify-end gap-2"><button className="text-gray-400 hover:text-blue-500 p-1"><Pencil size={18} /></button><button className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={18} /></button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredWorkers.length === 0 && <div className="p-12 text-center text-gray-400 text-sm">No workers found.</div>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PATIENTS TAB */}
      {activeTab === 'patients' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { /* open modal */ }} className="bg-mamacare-dark text-white px-4 md:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 shadow-md text-sm md:text-base"><Plus size={18} /> Register Patient</button>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {isLoading ? <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                    <tr><th className="px-4 md:px-6 py-4 font-medium">Patient</th><th className="px-4 md:px-6 py-4 font-medium">Email</th><th className="px-4 md:px-6 py-4 font-medium">Facility</th><th className="px-4 md:px-6 py-4 font-medium">Assign</th><th className="px-4 md:px-6 py-4 font-medium text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredMothers.map((m: any) => (
                      <tr key={m._id} className="hover:bg-gray-50/50">
                        <td className="px-4 md:px-6 py-4 font-medium text-gray-800"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark font-bold text-xs shrink-0">{m.fullName?.charAt(0) || 'M'}</div><span className="truncate">{m.fullName}</span></div></td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">{m.email}</td>
                        <td className="px-4 md:px-6 py-4">{m.facility ? <span className="bg-green-100 text-green-700 px-2 py-1 rounded-md text-xs font-semibold whitespace-nowrap">{m.facility.name}</span> : <span className="bg-red-100 text-red-700 px-2 py-1 rounded-md text-xs font-semibold whitespace-nowrap">Unassigned</span>}</td>
                        <td className="px-4 md:px-6 py-4"><select className="px-2 md:px-3 py-2 border rounded-lg text-sm bg-white w-full min-w-[140px] max-w-xs"><option>Assign...</option></select></td>
                        <td className="px-4 md:px-6 py-4 text-right"><button className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={18} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredMothers.length === 0 && <div className="p-12 text-center text-gray-400 text-sm">No mothers found.</div>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODALS GO HERE (Use the previous full code for the modals) */}
    </div>
  );
}