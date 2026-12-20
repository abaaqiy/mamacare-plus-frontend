import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Users, Calendar, Plus, Loader2, CheckCircle2, X, UserMinus, ShieldCheck, Clock, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../api/axiosClient';

type Tab = 'overview' | 'staff' | 'appointments';

// Doctor-only specialties
const SPECIALTY_OPTIONS = [
  'General Medicine',
  'Obstetrics & Gynecology',
  'Pediatrics',
  'Internal Medicine',
  'Family Medicine',
  'General Surgery',
  'Other',
];

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const checkAvailability = (worker: any, scheduledAt: string | Date): { available: boolean; reason?: string } => {
  if (worker.availabilityStatus === 'UNAVAILABLE') {
    return { available: false, reason: 'Status is UNAVAILABLE' };
  }
  const date = new Date(scheduledAt);
  const dayName = date.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const daySchedule = worker.workingHours?.[dayName];

  if (!daySchedule) return { available: false, reason: `No schedule for ${dayName}` };
  if (!daySchedule.isAvailable) return { available: false, reason: `Not available on ${dayName}s` };

  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  const apptMinutes = date.getHours() * 60 + date.getMinutes();
  const start = toMinutes(daySchedule.start);
  const end = toMinutes(daySchedule.end);

  if (apptMinutes < start || apptMinutes >= end) {
    return { available: false, reason: `Works ${daySchedule.start}–${daySchedule.end} on ${dayName}s` };
  }
  return { available: true };
};

const getAvailabilitySummary = (worker: any) => {
  if (worker.availabilityStatus === 'UNAVAILABLE') {
    return <span className="text-xs font-medium text-red-600">Unavailable</span>;
  }
  const activeDays = DAYS.filter((d) => worker.workingHours?.[d]?.isAvailable);
  if (activeDays.length === 0) {
    return <span className="text-xs font-medium text-orange-600">No hours set</span>;
  }
  return (
    <span className="text-xs text-gray-600">
      {activeDays.length} day{activeDays.length > 1 ? 's' : ''}/week:{' '}
      <span className="text-gray-500">{activeDays.map((d) => d.slice(0, 3)).join(', ')}</span>
    </span>
  );
};

const getAppointmentDay = (scheduledAt: string | Date) =>
  new Date(scheduledAt).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

export default function FacilityDashboard() {
  const location = useLocation();
  const searchQuery = (new URLSearchParams(location.search).get('search') || '').toLowerCase();

  let initialTab: Tab = 'overview';
  if (location.pathname.includes('staff')) initialTab = 'staff';
  if (location.pathname.includes('appointments')) initialTab = 'appointments';

  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const [workers, setWorkers] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [isEditWorkerModalOpen, setIsEditWorkerModalOpen] = useState(false);
  const [editingWorkerId, setEditingWorkerId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [workerForm, setWorkerForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    specialty: 'General Medicine',
  });

  const [editWorkerForm, setEditWorkerForm] = useState({
    fullName: '',
    phone: '',
    specialty: 'General Medicine',
    isVerified: true,
    availabilityStatus: 'AVAILABLE',
  });

  useEffect(() => {
    if (location.pathname.includes('staff')) setActiveTab('staff');
    else if (location.pathname.includes('appointments')) setActiveTab('appointments');
    else setActiveTab('overview');
  }, [location.pathname]);

  useEffect(() => {
    fetchFacilityData();
  }, []);

  const fetchFacilityData = async () => {
    setIsLoading(true);
    try {
      const [workersRes, aptsRes] = await Promise.allSettled([
        axiosClient.get('/facilities/my-workers'),
        axiosClient.get('/facilities/my-appointments'),
      ]);
      if (workersRes.status === 'fulfilled') setWorkers(workersRes.value.data.workers || []);
      if (aptsRes.status === 'fulfilled') setAppointments(aptsRes.value.data.appointments || []);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  // ---- STAFF ----
  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // Always DOCTOR now
      await axiosClient.post('/facilities/workers', {
        fullName: workerForm.fullName,
        email: workerForm.email,
        phone: workerForm.phone,
        password: workerForm.password,
        professionalRole: 'DOCTOR',
        specialty: workerForm.specialty,
      });
      toast.success('Doctor onboarded! Pending validation.');
      setIsWorkerModalOpen(false);
      setWorkerForm({ fullName: '', email: '', phone: '', password: '', specialty: 'General Medicine' });
      fetchFacilityData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to onboard worker');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditWorkerModal = (worker: any) => {
    setEditingWorkerId(worker._id);
    setEditWorkerForm({
      fullName: worker.user?.fullName || '',
      phone: worker.user?.phone || '',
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
      await axiosClient.patch(`/facilities/workers/${editingWorkerId}`, {
        fullName: editWorkerForm.fullName,
        phone: editWorkerForm.phone,
        specialty: editWorkerForm.specialty,
        isVerified: editWorkerForm.isVerified,
        availabilityStatus: editWorkerForm.availabilityStatus,
      });
      toast.success('Worker updated successfully');
      setIsEditWorkerModalOpen(false);
      fetchFacilityData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update worker');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleValidateWorker = async (id: string) => {
    try {
      await axiosClient.patch(`/facilities/workers/${id}/validate`);
      toast.success('Worker validated and activated!');
      fetchFacilityData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to validate');
    }
  };

  const handleRemoveWorker = async (id: string) => {
    toast('Deactivate this worker?', {
      action: {
        label: 'Deactivate',
        onClick: async () => {
          try {
            await axiosClient.patch(`/facilities/workers/${id}/deactivate`);
            toast.success('Worker deactivated');
            fetchFacilityData();
          } catch {
            toast.error('Failed to deactivate');
          }
        },
      },
    });
  };

  // ---- APPOINTMENTS ----
  const handleAssignDoctor = async (appointmentId: string, doctorId: string) => {
    if (!doctorId) return;
    const apt = appointments.find((a) => a._id === appointmentId);
    const worker = workers.find((w) => w._id === doctorId);
    if (apt && worker) {
      const avail = checkAvailability(worker, apt.scheduledAt);
      if (!avail.available) {
        toast.error(`Cannot assign: ${avail.reason}`);
        return;
      }
    }
    try {
      await axiosClient.patch('/facilities/appointments/assign', { appointmentId, doctorId });
      toast.success('Doctor assigned successfully');
      fetchFacilityData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to assign doctor');
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PENDING: 'bg-orange-100 text-orange-700',
      ASSIGNED: 'bg-purple-100 text-purple-700',
      ACCEPTED: 'bg-green-100 text-green-700',
      ATTENDED: 'bg-blue-100 text-blue-700',
      MISSED: 'bg-gray-100 text-gray-700',
      CANCELLED: 'bg-gray-100 text-gray-700',
    };
    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${styles[status] || 'bg-gray-100'}`}>
        {status}
      </span>
    );
  };

  const formatDoctorOption = (w: any) => {
    const name = w.user?.fullName || 'Unknown';
    const spec = w.specialty ? ` — ${w.specialty}` : '';
    return `Dr. ${name}${spec}`;
  };

  const filteredWorkers = workers.filter(
    (w) =>
      (w.user?.fullName || '').toLowerCase().includes(searchQuery) ||
      (w.user?.email || '').toLowerCase().includes(searchQuery) ||
      (w.professionalRole || '').toLowerCase().includes(searchQuery) ||
      (w.specialty || '').toLowerCase().includes(searchQuery)
  );

  const filteredAppointments = appointments.filter(
    (apt) =>
      (apt.mother?.fullName || '').toLowerCase().includes(searchQuery) ||
      (apt.healthcareWorker?.user?.fullName || '').toLowerCase().includes(searchQuery) ||
      (apt.reason || '').toLowerCase().includes(searchQuery)
  );

  const scheduleList = workers.filter((w) => w.user?.isValidated);

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">Facility Admin Portal</h1>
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

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center text-blue-500">
                  <Users size={28} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Staff</p>
                  <p className="text-3xl font-bold text-gray-900">{workers.length}</p>
                </div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center text-green-500">
                  <Calendar size={28} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Appointments</p>
                  <p className="text-3xl font-bold text-gray-900">{appointments.length}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#E29A6A] rounded-2xl p-4 flex flex-col">
            <h3 className="font-bold text-gray-900 mb-3 text-sm">Doctor's Schedule</h3>
            {isLoading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="animate-spin text-gray-700" size={20} />
              </div>
            ) : scheduleList.length === 0 ? (
              <p className="text-xs text-gray-700 py-4">
                No validated doctors yet. Onboard a worker to see their schedule here.
              </p>
            ) : (
              <div className="space-y-2 flex-1">
                {scheduleList.slice(0, 6).map((w: any) => (
                  <div
                    key={w._id}
                    className="bg-white rounded-lg px-3 py-2 flex items-center justify-between"
                  >
                    <span className="text-xs font-medium text-gray-800 truncate max-w-[200px]">
                      {w.user?.fullName ? `Dr. ${w.user.fullName}` : 'Doctor'}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                        w.availabilityStatus === 'UNAVAILABLE'
                          ? 'bg-gray-100 text-gray-600'
                          : 'bg-[#00765d] text-white'
                      }`}
                    >
                      {w.availabilityStatus === 'UNAVAILABLE' ? 'Unavailable' : 'Available'}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <Link
              to="/facility/staff"
              className="text-center text-xs font-medium text-gray-800 hover:underline mt-3"
            >
              See all
            </Link>
          </div>
        </div>
      )}

      {activeTab === 'staff' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setIsWorkerModalOpen(true)}
              className="bg-mamacare-dark text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2"
            >
              <Plus size={18} /> Onboard New Doctor
            </button>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 font-medium">Name</th>
                    <th className="px-6 py-4 font-medium">Specialty</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 font-medium">Availability</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredWorkers.map((w: any) => (
                    <tr key={w._id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-800">{w.user?.fullName}</p>
                        <p className="text-xs text-gray-500">{w.user?.email}</p>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{w.specialty || '—'}</td>
                      <td className="px-6 py-4">
                        {w.user?.isValidated ? (
                          <span className="inline-flex items-center gap-1 text-green-600 font-medium text-xs">
                            <CheckCircle2 size={14} /> Validated
                          </span>
                        ) : (
                          <span className="text-orange-500 font-medium text-xs">Pending</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              w.availabilityStatus === 'AVAILABLE' ? 'text-green-600' : 'text-red-600'
                            }`}
                          >
                            <Clock size={12} />{' '}
                            {w.availabilityStatus === 'AVAILABLE' ? 'Available' : 'Unavailable'}
                          </span>
                          {getAvailabilitySummary(w)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right flex justify-end gap-2">
                        <button
                          onClick={() => openEditWorkerModal(w)}
                          className="text-gray-400 hover:text-blue-500 p-1 bg-gray-50 hover:bg-blue-50 rounded"
                          title="Edit worker"
                        >
                          <Pencil size={18} />
                        </button>
                        {!w.user?.isValidated && (
                          <button
                            onClick={() => handleValidateWorker(w._id)}
                            className="text-xs bg-green-50 text-green-700 px-3 py-1.5 rounded-lg font-bold hover:bg-green-100 flex items-center gap-1"
                          >
                            <ShieldCheck size={14} /> Validate
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveWorker(w._id)}
                          className="text-red-400 hover:text-red-600 p-1 bg-red-50 hover:bg-red-100 rounded"
                          title="Deactivate"
                        >
                          <UserMinus size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredWorkers.length === 0 && (
                <div className="p-12 text-center text-gray-400 text-sm">
                  {searchQuery ? 'No workers match your search.' : 'No doctors onboarded yet.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1020px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 font-medium">Patient</th>
                  <th className="px-6 py-4 font-medium">Date & Time</th>
                  <th className="px-6 py-4 font-medium">Assign Doctor</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredAppointments.map((apt: any) => {
                  const apptDay = getAppointmentDay(apt.scheduledAt);
                  return (
                    <tr key={apt._id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-4 font-medium text-gray-800">
                        {apt.mother?.fullName || 'Unknown'}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {new Date(apt.scheduledAt).toLocaleDateString('en-GB', {
                          weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
                        })}{' '}
                        at {new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}
                        <div className="text-xs text-gray-400 capitalize">{apptDay}</div>
                      </td>
                      <td className="px-6 py-4">
                        {apt.healthcareWorker ? (
                          <span className="font-medium text-gray-800">
                            {formatDoctorOption(apt.healthcareWorker)}
                          </span>
                        ) : (
                          <select
                            onChange={(e) => handleAssignDoctor(apt._id, e.target.value)}
                            className="px-3 py-1.5 border rounded-lg text-sm bg-white"
                            defaultValue=""
                          >
                            <option value="" disabled>Assign a doctor...</option>
                            {workers
                              .filter((w) => w.user?.isValidated)
                              .map((w: any) => {
                                const avail = checkAvailability(w, apt.scheduledAt);
                                return (
                                  <option key={w._id} value={w._id} disabled={!avail.available}>
                                    {formatDoctorOption(w)}
                                    {!avail.available ? ` — unavailable (${avail.reason})` : ''}
                                  </option>
                                );
                              })}
                          </select>
                        )}
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(apt.status)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredAppointments.length === 0 && (
              <div className="p-12 text-center text-gray-400 text-sm">
                {searchQuery ? 'No appointments match your search.' : 'No appointments booked yet.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ONBOARD DOCTOR MODAL — role locked to DOCTOR */}
      {isWorkerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsWorkerModalOpen(false)}
          ></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Onboard New Doctor</h2>
              <button
                onClick={() => setIsWorkerModalOpen(false)}
                className="text-gray-400 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddWorker} className="space-y-4">
              <input
                type="text"
                placeholder="Full Name"
                value={workerForm.fullName}
                onChange={(e) => setWorkerForm({ ...workerForm, fullName: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="email"
                placeholder="Email Address"
                value={workerForm.email}
                onChange={(e) => setWorkerForm({ ...workerForm, email: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="text"
                placeholder="Phone Number"
                value={workerForm.phone}
                onChange={(e) => setWorkerForm({ ...workerForm, phone: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="password"
                placeholder="Temporary Password"
                value={workerForm.password}
                onChange={(e) => setWorkerForm({ ...workerForm, password: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg"
                required
              />
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Specialty</label>
                <select
                  value={workerForm.specialty}
                  onChange={(e) => setWorkerForm({ ...workerForm, specialty: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg bg-white"
                >
                  {SPECIALTY_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-400 mt-1">
                  Helps patients understand what this doctor focuses on.
                </p>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold mt-2 disabled:opacity-50"
              >
                {isSubmitting ? 'Onboarding...' : 'Create Doctor Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT WORKER MODAL */}
      {isEditWorkerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsEditWorkerModalOpen(false)}
          ></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Edit Doctor</h2>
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
                  onChange={(e) => setEditWorkerForm({ ...editWorkerForm, fullName: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
                <input
                  type="text"
                  value={editWorkerForm.phone}
                  onChange={(e) => setEditWorkerForm({ ...editWorkerForm, phone: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Specialty</label>
                <select
                  value={editWorkerForm.specialty}
                  onChange={(e) => setEditWorkerForm({ ...editWorkerForm, specialty: e.target.value })}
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