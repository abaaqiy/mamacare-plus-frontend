import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Building2, Stethoscope, Plus, Loader2, CheckCircle2, Activity, X, Pencil, Trash2,
  Users, UserCheck, UserX, ListChecks, Power, PowerOff,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getFacilities, createFacility, updateFacility, deleteFacility,
  getHealthcareWorkers, deleteWorker, updateWorker,
  getAllMothers, deleteMother,
  assignMotherToFacility,
} from '../api/admin';

type Tab = 'overview' | 'facilities' | 'workers' | 'patients';

// Doctor-only specialties — Nursing / Midwifery / Neonatology removed
const SPECIALTY_OPTIONS = [
  'General Medicine',
  'Obstetrics & Gynecology',
  'Pediatrics',
  'Internal Medicine',
  'Family Medicine',
  'General Surgery',
  'Other',
];

export default function AdminDashboard() {
  const location = useLocation();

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

  const [isFacilityModalOpen, setIsFacilityModalOpen] = useState(false);
  const [isEditWorkerModalOpen, setIsEditWorkerModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editingFacilityId, setEditingFacilityId] = useState<string | null>(null);
  const [editingWorkerId, setEditingWorkerId] = useState<string | null>(null);

  const [facilityForm, setFacilityForm] = useState({
    name: '',
    facilityType: 'HOSPITAL',
    address: { city: '', lga: '', state: '' },
    phone: '',
    email: '',
    adminEmail: '',
    adminPassword: '',
  });

  const [editWorkerForm, setEditWorkerForm] = useState({
    fullName: '',
    phone: '',
    facilityId: '',
    professionalRole: 'DOCTOR',
    specialty: 'General Medicine',
    isVerified: true,
    availabilityStatus: 'AVAILABLE',
  });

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
        getFacilities(true),
        getHealthcareWorkers(),
        getAllMothers(),
      ]);
      const facData = results[0].status === 'fulfilled' ? results[0].value : {};
      setFacilities(Array.isArray(facData) ? facData : (facData.facilities || facData.data || []));

      const workData = results[1].status === 'fulfilled' ? results[1].value : {};
      setWorkers(Array.isArray(workData) ? workData : (workData.workers || workData.data || []));

      const motherData = results[2].status === 'fulfilled' ? results[2].value : {};
      setMothers(Array.isArray(motherData) ? motherData : (motherData.mothers || motherData.data || []));
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setIsLoading(false);
    }
  };

  // ---------- DERIVED STATS ----------
  const totalFacilities = facilities.length;
  const activeFacilities = facilities.filter((f: any) => f.isActive).length;
  const deactivatedFacilities = facilities.filter((f: any) => !f.isActive).length;

  const totalWorkers = workers.length;
  const activeWorkers = workers.filter((w: any) => w.user?.isActive).length;
  const verifiedWorkers = workers.filter((w: any) => w.isVerified).length;

  const totalPatients = mothers.length;
  const assignedPatients = mothers.filter((m: any) => m.facility).length;
  const unassignedPatients = mothers.filter((m: any) => !m.facility).length;

  const facilityCounts = facilities.map((f: any) => {
    const count = mothers.filter((m: any) => {
      const mFacility = m.facility?._id || m.facility;
      return String(mFacility) === String(f._id);
    }).length;
    return { facility: f, count };
  });

  // ---------- FACILITY ----------
  const openFacilityModal = (facility?: any) => {
    if (facility) {
      setEditingFacilityId(facility._id);
      setFacilityForm({
        name: facility.name,
        facilityType: facility.facilityType,
        address: {
          city: facility.address?.city || '',
          lga: facility.address?.lga || '',
          state: facility.address?.state || '',
        },
        phone: facility.phone,
        email: facility.email || '',
        adminEmail: '',
        adminPassword: '',
      });
    } else {
      setEditingFacilityId(null);
      setFacilityForm({
        name: '',
        facilityType: 'HOSPITAL',
        address: { city: '', lga: '', state: '' },
        phone: '',
        email: '',
        adminEmail: '',
        adminPassword: '',
      });
    }
    setIsFacilityModalOpen(true);
  };

  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingFacilityId) {
        const { adminEmail, adminPassword, ...updateData } = facilityForm;
        await updateFacility(editingFacilityId, updateData);
        toast.success('Facility updated successfully');
      } else {
        await createFacility(facilityForm);
        toast.success('Facility & Admin created successfully');
      }
      setIsFacilityModalOpen(false);
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save facility');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteFacility = async (id: string) => {
    toast('Deactivate this facility?', {
      action: {
        label: 'Confirm',
        onClick: async () => {
          try {
            await deleteFacility(id);
            fetchData();
            toast.success('Facility deactivated');
          } catch {
            toast.error('Failed to delete');
          }
        },
      },
    });
  };

  // ---------- WORKER ----------
  const openEditWorkerModal = (worker: any) => {
    setEditingWorkerId(worker._id);
    setEditWorkerForm({
      fullName: worker.user?.fullName || '',
      phone: worker.user?.phone || '',
      facilityId: worker.facility?._id || worker.facility || '',
      professionalRole: worker.professionalRole || 'DOCTOR',
      specialty: worker.specialty || 'General Medicine',
      isVerified: worker.isVerified ?? true,
      availabilityStatus: worker.availabilityStatus || 'AVAILABLE',
    });
    setIsEditWorkerModalOpen(true);
  };

  const handleUpdateWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorkerId) return;
    setIsSubmitting(true);
    try {
      const res = await updateWorker(editingWorkerId, {
        fullName: editWorkerForm.fullName,
        phone: editWorkerForm.phone,
        facilityId: editWorkerForm.facilityId || undefined,
        professionalRole: editWorkerForm.professionalRole,
        specialty: editWorkerForm.specialty || undefined,
        isVerified: editWorkerForm.isVerified,
        availabilityStatus: editWorkerForm.availabilityStatus,
      });
      setWorkers((prev) => prev.map((w) => (w._id === editingWorkerId ? res.worker : w)));
      setIsEditWorkerModalOpen(false);
      toast.success('Worker updated');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update worker');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteWorker = async (id: string) => {
    toast('Delete this worker permanently?', {
      action: {
        label: 'Delete',
        onClick: async () => {
          try {
            await deleteWorker(id);
            setWorkers((prev) => prev.filter((w) => w._id !== id));
            toast.success('Worker deleted');
          } catch {
            toast.error('Failed to delete');
          }
        },
      },
    });
  };

  // ---------- PATIENT ----------
  const handleDeleteMother = async (id: string) => {
    toast('Delete this patient permanently?', {
      action: {
        label: 'Confirm',
        onClick: async () => {
          try {
            await deleteMother(id);
            fetchData();
            toast.success('Patient deleted');
          } catch {
            toast.error('Failed to delete');
          }
        },
      },
    });
  };

  const handleAssignFacility = async (motherId: string, facilityId: string) => {
    if (!facilityId) return;
    try {
      await assignMotherToFacility(motherId, facilityId);
      toast.success('Facility assigned');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to assign facility');
    }
  };

  const getFacilityDisplay = (mother: any): { name: string; isAssigned: boolean } => {
    if (!mother.facility) return { name: 'Not assigned', isAssigned: false };
    if (typeof mother.facility === 'string') {
      const found = facilities.find((f: any) => f._id === mother.facility);
      return { name: found?.name || 'Assigned', isAssigned: true };
    }
    return { name: mother.facility.name || 'Assigned', isAssigned: true };
  };

  // Facility assignment dropdown filter — only facilities in the patient's state
  const getFacilityOptionsFor = (mother: any) => {
    return facilities
      .filter((f: any) => f.isActive)
      .filter((f: any) => {
        if (!mother.state) return true;
        const fState = (f.address?.state || '').toLowerCase().trim();
        const mState = (mother.state || '').toLowerCase().trim();
        if (!fState || !mState) return true;
        return (
          fState === mState ||
          fState.includes(mState) ||
          mState.includes(fState)
        );
      });
  };

  // ---------- SEARCH FILTERS ----------
  const filteredFacilities = facilities.filter(
    (f) =>
      (f.name || '').toLowerCase().includes(searchQuery) ||
      (f.address?.city || '').toLowerCase().includes(searchQuery) ||
      (f.address?.state || '').toLowerCase().includes(searchQuery)
  );
  const filteredWorkers = workers.filter(
    (w) =>
      (w.user?.fullName || '').toLowerCase().includes(searchQuery) ||
      (w.user?.email || '').toLowerCase().includes(searchQuery) ||
      (w.professionalRole || '').toLowerCase().includes(searchQuery)
  );
  const filteredMothers = mothers.filter(
    (m) =>
      (m.fullName || '').toLowerCase().includes(searchQuery) ||
      (m.email || '').toLowerCase().includes(searchQuery) ||
      (m.city || '').toLowerCase().includes(searchQuery) ||
      (m.state || '').toLowerCase().includes(searchQuery)
  );

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">Admin Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Manage facilities, staff, and patients.</p>
      </div>

      {searchQuery && activeTab !== 'overview' && (
        <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg text-sm font-medium flex justify-between items-center">
          <span>Showing results for "{searchQuery}"</span>
          <button
            onClick={() => window.history.replaceState({}, '', location.pathname)}
            className="text-xs underline"
          >
            Clear
          </button>
        </div>
      )}

      {/* ===================== OVERVIEW TAB ===================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {/* Total Facilities */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-11 h-11 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark mb-3">
                <Building2 size={22} />
              </div>
              <p className="text-sm font-medium text-gray-500">Total Facilities</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {isLoading ? '-' : totalFacilities}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {activeFacilities} active · {deactivatedFacilities} deactivated
              </p>
            </div>

            {/* Active Facilities */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-11 h-11 rounded-full bg-green-50 flex items-center justify-center text-green-600 mb-3">
                <Power size={22} />
              </div>
              <p className="text-sm font-medium text-gray-500">Active Facilities</p>
              <p className="text-3xl font-bold text-green-600 mt-1">
                {isLoading ? '-' : activeFacilities}
              </p>
              <p className="text-xs text-gray-400 mt-1">Currently operating</p>
            </div>

            {/* Deactivated Facilities */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-11 h-11 rounded-full bg-red-50 flex items-center justify-center text-red-500 mb-3">
                <PowerOff size={22} />
              </div>
              <p className="text-sm font-medium text-gray-500">Deactivated Facilities</p>
              <p className="text-3xl font-bold text-red-500 mt-1">
                {isLoading ? '-' : deactivatedFacilities}
              </p>
              <p className="text-xs text-gray-400 mt-1">Inactive or closed</p>
            </div>

            {/* Total Workers */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-11 h-11 rounded-full bg-mamacare-light/20 flex items-center justify-center text-mamacare-light mb-3">
                <Stethoscope size={22} />
              </div>
              <p className="text-sm font-medium text-gray-500">Total Workers</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {isLoading ? '-' : totalWorkers}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {activeWorkers} active · {verifiedWorkers} verified
              </p>
            </div>

            {/* Total Patients */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-11 h-11 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 mb-3">
                <Users size={22} />
              </div>
              <p className="text-sm font-medium text-gray-500">Total Patients</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {isLoading ? '-' : totalPatients}
              </p>
              <p className="text-xs text-gray-400 mt-1">Registered mothers</p>
            </div>

            {/* Assigned Patients */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-11 h-11 rounded-full bg-green-50 flex items-center justify-center text-green-600 mb-3">
                <UserCheck size={22} />
              </div>
              <p className="text-sm font-medium text-gray-500">Assigned Patients</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {isLoading ? '-' : assignedPatients}
              </p>
              <p className="text-xs text-gray-400 mt-1">Linked to a facility</p>
            </div>

            {/* Unassigned Patients */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-11 h-11 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 mb-3">
                <UserX size={22} />
              </div>
              <p className="text-sm font-medium text-gray-500">Unassigned Patients</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {isLoading ? '-' : unassignedPatients}
              </p>
              <p className="text-xs text-gray-400 mt-1">No facility yet</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
            <div className="bg-mamacare-dark p-6 rounded-2xl shadow-md text-white flex flex-col justify-between min-h-[160px]">
              <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center">
                <Activity size={22} />
              </div>
              <div>
                <p className="text-sm font-medium opacity-80">System Status</p>
                <p className="text-xl font-bold mt-1 flex items-center gap-2">
                  <span className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></span>{' '}
                  Operational
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <ListChecks size={18} className="text-mamacare-dark" />
                <h2 className="font-bold text-gray-800">Patients per Facility</h2>
              </div>

              {isLoading ? (
                <div className="p-6 flex justify-center">
                  <Loader2 className="animate-spin text-mamacare-dark" size={24} />
                </div>
              ) : facilityCounts.length === 0 ? (
                <p className="text-sm text-gray-400">No facilities yet.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {facilityCounts
                    .sort((a, b) => b.count - a.count)
                    .map(({ facility, count }) => {
                      const maxCount = Math.max(...facilityCounts.map((f) => f.count), 1);
                      const pct = (count / maxCount) * 100;
                      return (
                        <div key={facility._id} className="flex items-center gap-3">
                          <div className="w-32 md:w-44 truncate text-sm text-gray-700 flex items-center gap-1.5">
                            {facility.name}
                            {!facility.isActive && (
                              <span className="text-[10px] font-semibold text-red-500 bg-red-50 px-1.5 py-0.5 rounded">
                                Inactive
                              </span>
                            )}
                          </div>
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                facility.isActive ? 'bg-mamacare-dark' : 'bg-red-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="w-10 text-right text-sm font-semibold text-gray-700">
                            {count}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================== FACILITIES TAB ===================== */}
      {activeTab === 'facilities' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => openFacilityModal()}
              className="bg-mamacare-dark text-white px-4 md:px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-mamacare-dark/90 shadow-md text-sm md:text-base"
            >
              <Plus size={18} /> Add Facility
            </button>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {isLoading ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="animate-spin text-mamacare-dark" size={32} />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                    <tr>
                      <th className="px-4 md:px-6 py-4 font-medium">Facility</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Type</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Location</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Phone</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Status</th>
                      <th className="px-4 md:px-6 py-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredFacilities.map((f: any) => (
                      <tr key={f._id} className="hover:bg-gray-50/50">
                        <td className="px-4 md:px-6 py-4 font-medium text-gray-800">
                          {f.name}
                        </td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">
                          {f.facilityType}
                        </td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">
                          {f.address?.city}, {f.address?.state}
                        </td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">{f.phone}</td>
                        <td className="px-4 md:px-6 py-4">
                          {f.isActive ? (
                            <span className="inline-flex items-center gap-1 text-green-600 font-medium text-xs whitespace-nowrap">
                              <CheckCircle2 size={14} /> Active
                            </span>
                          ) : (
                            <span className="text-red-500 font-medium text-xs">Deactivated</span>
                          )}
                        </td>
                        <td className="px-4 md:px-6 py-4 text-right whitespace-nowrap">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openFacilityModal(f)}
                              className="text-gray-400 hover:text-blue-500 p-1"
                            >
                              <Pencil size={18} />
                            </button>
                            <button
                              onClick={() => handleDeleteFacility(f._id)}
                              className="text-gray-400 hover:text-red-500 p-1"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredFacilities.length === 0 && (
                  <div className="p-12 text-center text-gray-400 text-sm">
                    No facilities found.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== WORKERS TAB ===================== */}
      {activeTab === 'workers' && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-100 text-blue-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
            <Users size={16} className="mt-0.5 shrink-0" />
            <div>
              Workers are onboarded by their respective <strong>Facility Admins</strong>. Use this view to monitor or edit worker profiles, or remove access if needed.
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {isLoading ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="animate-spin text-mamacare-dark" size={32} />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                    <tr>
                      <th className="px-4 md:px-6 py-4 font-medium">Worker</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Role</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Facility</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Status</th>
                      <th className="px-4 md:px-6 py-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredWorkers.map((w: any) => (
                      <tr key={w._id} className="hover:bg-gray-50/50">
                        <td className="px-4 md:px-6 py-4">
                          <div>
                            <p className="font-medium text-gray-800">
                              {w.user?.fullName || 'Unknown'}
                            </p>
                            <p className="text-xs text-gray-500">{w.user?.email || '—'}</p>
                          </div>
                        </td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">
                          {w.professionalRole}
                        </td>
                        <td className="px-4 md:px-6 py-4 text-gray-600">
                          {w.facility?.name || 'N/A'}
                        </td>
                        <td className="px-4 md:px-6 py-4">
                          {w.isVerified ? (
                            <span className="inline-flex items-center gap-1 text-green-600 font-medium text-xs whitespace-nowrap">
                              <CheckCircle2 size={14} /> Verified
                            </span>
                          ) : (
                            <span className="text-orange-500 font-medium text-xs">Pending</span>
                          )}
                        </td>
                        <td className="px-4 md:px-6 py-4 text-right whitespace-nowrap">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openEditWorkerModal(w)}
                              className="text-gray-400 hover:text-blue-500 p-1"
                            >
                              <Pencil size={18} />
                            </button>
                            <button
                              onClick={() => handleDeleteWorker(w._id)}
                              className="text-gray-400 hover:text-red-500 p-1"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredWorkers.length === 0 && (
                  <div className="p-12 text-center text-gray-400 text-sm">
                    No workers found.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== PATIENTS TAB ===================== */}
      {activeTab === 'patients' && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-100 text-blue-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
            <Users size={16} className="mt-0.5 shrink-0" />
            <div>
              Patients self-register from the login page. Use this view to monitor them, assign them to a facility, or remove accounts if needed.
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {isLoading ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="animate-spin text-mamacare-dark" size={32} />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1080px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                    <tr>
                      <th className="px-4 md:px-6 py-4 font-medium">Patient</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Email</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Location</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Current Facility</th>
                      <th className="px-4 md:px-6 py-4 font-medium">Assign Facility</th>
                      <th className="px-4 md:px-6 py-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredMothers.map((m: any) => {
                      const facilityDisplay = getFacilityDisplay(m);
                      const currentFacilityId = m.facility?._id || m.facility || '';
                      const facilityOptions = getFacilityOptionsFor(m);
                      return (
                        <tr key={m._id} className="hover:bg-gray-50/50">
                          <td className="px-4 md:px-6 py-4 font-medium text-gray-800">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark font-bold text-xs shrink-0">
                                {m.fullName?.charAt(0) || 'M'}
                              </div>
                              <span className="truncate">{m.fullName}</span>
                            </div>
                          </td>
                          <td className="px-4 md:px-6 py-4 text-gray-600">{m.email}</td>
                          <td className="px-4 md:px-6 py-4 text-gray-600 text-xs">
                            {m.city && m.state ? `${m.city}, ${m.state}` : '—'}
                          </td>
                          <td className="px-4 md:px-6 py-4">
                            {facilityDisplay.isAssigned ? (
                              <span className="bg-green-100 text-green-700 px-2 py-1 rounded-md text-xs font-semibold whitespace-nowrap">
                                {facilityDisplay.name}
                              </span>
                            ) : (
                              <span className="bg-gray-100 text-gray-500 px-2 py-1 rounded-md text-xs font-semibold whitespace-nowrap">
                                Not assigned
                              </span>
                            )}
                          </td>
                          <td className="px-4 md:px-6 py-4">
                            <select
                              onChange={(e) => handleAssignFacility(m._id, e.target.value)}
                              value={currentFacilityId}
                              className="px-2 md:px-3 py-2 border rounded-lg text-sm bg-white w-full min-w-[160px] max-w-xs"
                            >
                              <option value="" disabled>
                                {facilityDisplay.isAssigned ? 'Change facility...' : 'Assign facility...'}
                              </option>
                              {facilityOptions.map((f: any) => (
                                <option key={f._id} value={f._id}>
                                  {f.name}
                                  {f.address?.city ? ` — ${f.address.city}` : ''}
                                </option>
                              ))}
                              {facilityOptions.length === 0 && (
                                <option value="" disabled>
                                  No facilities in this state
                                </option>
                              )}
                            </select>
                            {facilityOptions.length === 0 && m.state && (
                              <p className="text-[10px] text-amber-600 mt-1">
                                No facilities in {m.state}
                              </p>
                            )}
                          </td>
                          <td className="px-4 md:px-6 py-4 text-right">
                            <button
                              onClick={() => handleDeleteMother(m._id)}
                              className="text-gray-400 hover:text-red-500 p-1"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {filteredMothers.length === 0 && (
                  <div className="p-12 text-center text-gray-400 text-sm">
                    No patients found.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== FACILITY MODAL ===================== */}
      {isFacilityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsFacilityModalOpen(false)}
          ></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">
                {editingFacilityId ? 'Edit Facility' : 'Add New Facility'}
              </h2>
              <button
                onClick={() => setIsFacilityModalOpen(false)}
                className="text-gray-400 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveFacility} className="space-y-4">
              <input
                type="text"
                placeholder="Facility Name"
                value={facilityForm.name}
                onChange={(e) => setFacilityForm({ ...facilityForm, name: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg"
                required
              />
              <select
                value={facilityForm.facilityType}
                onChange={(e) => setFacilityForm({ ...facilityForm, facilityType: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg bg-white"
              >
                <option value="HOSPITAL">Hospital</option>
                <option value="CLINIC">Clinic</option>
                <option value="MATERNITY_HOME">Maternity Home</option>
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="City"
                  value={facilityForm.address.city}
                  onChange={(e) =>
                    setFacilityForm({
                      ...facilityForm,
                      address: { ...facilityForm.address, city: e.target.value },
                    })
                  }
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
                <input
                  type="text"
                  placeholder="State"
                  value={facilityForm.address.state}
                  onChange={(e) =>
                    setFacilityForm({
                      ...facilityForm,
                      address: { ...facilityForm.address, state: e.target.value },
                    })
                  }
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
              </div>
              <input
                type="text"
                placeholder="LGA"
                value={facilityForm.address.lga}
                onChange={(e) =>
                  setFacilityForm({
                    ...facilityForm,
                    address: { ...facilityForm.address, lga: e.target.value },
                  })
                }
                className="w-full px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="text"
                placeholder="Phone"
                value={facilityForm.phone}
                onChange={(e) => setFacilityForm({ ...facilityForm, phone: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="email"
                placeholder="Facility Email"
                value={facilityForm.email}
                onChange={(e) => setFacilityForm({ ...facilityForm, email: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg"
                required
              />

              {!editingFacilityId && (
                <div className="border-t border-gray-100 pt-4 mt-4">
                  <p className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">
                    Create Facility Admin Account
                  </p>
                  <input
                    type="email"
                    placeholder="Admin Email Address"
                    value={facilityForm.adminEmail}
                    onChange={(e) => setFacilityForm({ ...facilityForm, adminEmail: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg mb-2"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Admin Password"
                    value={facilityForm.adminPassword}
                    onChange={(e) => setFacilityForm({ ...facilityForm, adminPassword: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold mt-4 disabled:opacity-50"
              >
                {isSubmitting
                  ? 'Saving...'
                  : editingFacilityId
                  ? 'Update Facility'
                  : 'Create Facility & Admin'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ===================== EDIT WORKER MODAL ===================== */}
      {isEditWorkerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsEditWorkerModalOpen(false)}
          ></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Edit Worker</h2>
              <button
                onClick={() => setIsEditWorkerModalOpen(false)}
                className="text-gray-400 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdateWorker} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editWorkerForm.fullName}
                  onChange={(e) =>
                    setEditWorkerForm({ ...editWorkerForm, fullName: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
                <input
                  type="text"
                  value={editWorkerForm.phone}
                  onChange={(e) =>
                    setEditWorkerForm({ ...editWorkerForm, phone: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Facility</label>
                <select
                  value={editWorkerForm.facilityId}
                  onChange={(e) =>
                    setEditWorkerForm({ ...editWorkerForm, facilityId: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg bg-white"
                  required
                >
                  <option value="">Select a facility...</option>
                  {facilities.map((f: any) => (
                    <option key={f._id} value={f._id}>{f.name}</option>
                  ))}
                </select>
              </div>

              {/* Role locked to DOCTOR */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Professional Role
                </label>
                <select
                  value="DOCTOR"
                  disabled
                  className="w-full px-4 py-2 border rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                >
                  <option value="DOCTOR">Doctor</option>
                </select>
                <p className="text-xs text-gray-400 mt-1">
                  Only doctors can be onboarded by Facility Admins.
                </p>
              </div>

              {/* Specialty dropdown — doctor-only list */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Specialty</label>
                <select
                  value={editWorkerForm.specialty}
                  onChange={(e) =>
                    setEditWorkerForm({ ...editWorkerForm, specialty: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg bg-white"
                >
                  {SPECIALTY_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Availability Status
                </label>
                <select
                  value={editWorkerForm.availabilityStatus}
                  onChange={(e) =>
                    setEditWorkerForm({ ...editWorkerForm, availabilityStatus: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg bg-white"
                >
                  <option value="AVAILABLE">Available</option>
                  <option value="UNAVAILABLE">Unavailable</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={editWorkerForm.isVerified}
                  onChange={(e) =>
                    setEditWorkerForm({ ...editWorkerForm, isVerified: e.target.checked })
                  }
                  className="w-4 h-4"
                />
                Verified
              </label>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold mt-2 disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}