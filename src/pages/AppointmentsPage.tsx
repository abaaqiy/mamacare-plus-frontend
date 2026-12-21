import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Calendar, Clock, Loader2, X, FileText, MessageCircle, Check, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getWorkerAppointments, updateAppointmentStatus, createFollowUp } from '../api/appointments';
import { createRecord } from '../api/records';
import { openWhatsApp } from '../utils/whatsapp';

export default function AppointmentsPage() {
  const location = useLocation();
  const searchQuery = (new URLSearchParams(location.search).get('search') || '').toLowerCase();

  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [isSavingRecord, setIsSavingRecord] = useState(false);
  const [recordForm, setRecordForm] = useState({
    bloodPressure: '', weight: '', temperature: '', fetalHeartRate: '',
    gestationalAge: '', clinicalNotes: '', nextVisitDate: '',
  });

  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [followUpPatient, setFollowUpPatient] = useState<any>(null);
  const [isSavingFollowUp, setIsSavingFollowUp] = useState(false);
  const [followUpForm, setFollowUpForm] = useState({ reason: '', dueAt: '', notes: '' });

  useEffect(() => { fetchAppointments(); }, []);

  const fetchAppointments = async () => {
    setIsLoading(true);
    try {
      const data = await getWorkerAppointments();
      setAppointments(data.appointments || []);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await updateAppointmentStatus(id, newStatus);
      setAppointments((prev) =>
        prev.map((apt) => (apt._id === id ? { ...apt, status: newStatus } : apt))
      );
      if (newStatus === 'ACCEPTED') toast.success('Appointment accepted');
      else if (newStatus === 'REJECTED') toast.success('Appointment rejected');
      else toast.success(`Marked as ${newStatus.toLowerCase()}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update');
    }
  };

  const openRecordModal = (apt: any) => {
    setSelectedPatient(apt);
    setRecordForm({
      bloodPressure: '', weight: '', temperature: '', fetalHeartRate: '',
      gestationalAge: '', clinicalNotes: '', nextVisitDate: '',
    });
    setIsRecordModalOpen(true);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingRecord(true);
    try {
      await createRecord({
        motherId: selectedPatient.mother._id,
        appointmentId: selectedPatient._id,
        ...recordForm,
      });
      toast.success('Medical record saved!');
      setIsRecordModalOpen(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save record');
    } finally {
      setIsSavingRecord(false);
    }
  };

  const openFollowUpModal = (apt: any) => {
    setFollowUpPatient(apt);
    setFollowUpForm({ reason: '', dueAt: '', notes: '' });
    setIsFollowUpModalOpen(true);
  };

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingFollowUp(true);
    try {
      await createFollowUp({
        motherId: followUpPatient.mother._id,
        appointmentId: followUpPatient._id,
        reason: followUpForm.reason,
        dueAt: followUpForm.dueAt,
        notes: followUpForm.notes,
      });
      toast.success('Follow-up scheduled!');
      setIsFollowUpModalOpen(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create follow-up');
    } finally {
      setIsSavingFollowUp(false);
    }
  };

  const handleWhatsAppReminder = (apt: any) => {
    const phone = apt.mother?.phone;
    if (!phone) {
      toast.error("This patient doesn't have a phone number on file.");
      return;
    }

    const patientName = apt.mother?.fullName || 'Patient';
    const facilityName = apt.facility?.name || 'MamaCare Clinic';
    const dateStr = new Date(apt.scheduledAt).toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
    const timeStr = new Date(apt.scheduledAt).toLocaleTimeString([], {
      hour: '2-digit', minute: '2-digit',
    });

    const message = `Hello ${patientName}, this is a friendly reminder from ${facilityName}. You have an appointment scheduled for ${dateStr} at ${timeStr}.\n\nPlease reply if you need to reschedule or have any questions.\n\nThank you,\nMamaCare+`;

    const opened = openWhatsApp(phone, message);
    if (!opened) toast.error('Invalid phone number for WhatsApp.');
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'PENDING': return 'Pending';
      case 'ASSIGNED':
      case 'ACCEPTED': return 'Scheduled';
      case 'REJECTED': return 'Rejected';
      case 'ATTENDED': return 'Attended';
      case 'MISSED': return 'Missed';
      case 'CANCELLED': return 'Cancelled';
      default: return status;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PENDING: 'bg-orange-100 text-orange-700',
      ASSIGNED: 'bg-green-100 text-green-700',
      ACCEPTED: 'bg-green-100 text-green-700',
      REJECTED: 'bg-red-100 text-red-700',
      ATTENDED: 'bg-blue-100 text-blue-700',
      MISSED: 'bg-gray-100 text-gray-700',
      CANCELLED: 'bg-gray-100 text-gray-700',
    };
    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${styles[status] || 'bg-gray-100'}`}>
        {getStatusLabel(status)}
      </span>
    );
  };

  const filteredBySearch = appointments.filter(
    (apt) =>
      (apt.mother?.fullName || '').toLowerCase().includes(searchQuery) ||
      (apt.reason || '').toLowerCase().includes(searchQuery)
  );
  const scheduleList = filteredBySearch.filter((a) =>
    ['PENDING', 'ASSIGNED', 'ACCEPTED', 'ATTENDED', 'MISSED', 'CANCELLED', 'REJECTED'].includes(a.status)
  );

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">My Appointments</h1>
        <p className="text-sm text-gray-500 mt-1">
          Accept or reject new booking requests, and finalise outcomes for scheduled visits.
        </p>
      </div>

      {searchQuery && (
        <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg text-sm font-medium">
          Showing results for "{searchQuery}"
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="animate-spin text-mamacare-dark" size={32} />
          </div>
        ) : scheduleList.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            No appointments yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                <tr>
                  <th className="px-4 md:px-6 py-4 font-medium">Patient</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Date & Time</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Reason</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Status</th>
                  <th className="px-4 md:px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {scheduleList.map((apt) => (
                  <tr key={apt._id} className="hover:bg-gray-50/50">
                    <td className="px-4 md:px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark font-bold text-xs shrink-0">
                          {apt.mother?.fullName?.charAt(0) || 'P'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-800 truncate">
                            {apt.mother?.fullName || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {apt.mother?.phone || 'No phone'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-gray-600 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} /> {new Date(apt.scheduledAt).toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-gray-400">
                        <Clock size={14} />{' '}
                        {new Date(apt.scheduledAt).toLocaleTimeString([], { timeStyle: 'short' })}
                      </div>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-gray-600 max-w-xs truncate">{apt.reason}</td>
                    <td className="px-4 md:px-6 py-4">{getStatusBadge(apt.status)}</td>
                    <td className="px-4 md:px-6 py-4 text-right whitespace-nowrap">
                      <div className="flex justify-end items-center gap-2 flex-wrap">
                        {apt.status === 'PENDING' && (
                          <>
                            <button
                              onClick={() => handleStatusUpdate(apt._id, 'ACCEPTED')}
                              className="text-xs bg-green-50 text-green-700 px-3 py-1.5 rounded-lg font-bold hover:bg-green-100 inline-flex items-center gap-1"
                            >
                              <Check size={14} /> Accept
                            </button>
                            <button
                              onClick={() => handleStatusUpdate(apt._id, 'REJECTED')}
                              className="text-xs bg-red-50 text-red-600 px-3 py-1.5 rounded-lg font-bold hover:bg-red-100 inline-flex items-center gap-1"
                            >
                              <XCircle size={14} /> Reject
                            </button>
                          </>
                        )}

                        {(apt.status === 'ACCEPTED' || apt.status === 'ASSIGNED') && (
                          <>
                            <button
                              onClick={() => handleStatusUpdate(apt._id, 'ATTENDED')}
                              className="text-xs bg-blue-50 text-blue-600 px-2 md:px-3 py-1.5 rounded-lg font-bold hover:bg-blue-100"
                            >
                              Attended
                            </button>
                            <button
                              onClick={() => handleStatusUpdate(apt._id, 'MISSED')}
                              className="text-xs bg-gray-100 text-gray-700 px-2 md:px-3 py-1.5 rounded-lg font-bold hover:bg-gray-200"
                            >
                              Missed
                            </button>
                          </>
                        )}

                        {apt.status === 'ATTENDED' && (
                          <button
                            onClick={() => openRecordModal(apt)}
                            className="text-xs bg-purple-50 text-purple-600 px-3 py-1.5 rounded-lg font-bold hover:bg-purple-100 inline-flex items-center gap-1"
                          >
                            <FileText size={14} /> Add Record
                          </button>
                        )}

                        {apt.status === 'MISSED' && (
                          <button
                            onClick={() => openFollowUpModal(apt)}
                            className="text-xs bg-orange-50 text-orange-600 px-3 py-1.5 rounded-lg font-bold hover:bg-orange-100 inline-flex items-center gap-1"
                          >
                            <Calendar size={14} /> Follow-up
                          </button>
                        )}

                        {(apt.status === 'ACCEPTED' || apt.status === 'ASSIGNED') && (
                          <button
                            onClick={() => handleWhatsAppReminder(apt)}
                            disabled={!apt.mother?.phone}
                            className="bg-[#25D366] hover:bg-[#1ebe5a] text-white px-2 md:px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-40"
                            title={
                              apt.mother?.phone
                                ? 'Send appointment reminder via WhatsApp'
                                : 'Patient has no phone number on file'
                            }
                          >
                            <MessageCircle size={14} /> Remind
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RECORD MODAL */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsRecordModalOpen(false)}
          ></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-100">
              <h2 className="text-lg font-bold">
                Health Record for {selectedPatient?.mother?.fullName}
              </h2>
              <button
                onClick={() => setIsRecordModalOpen(false)}
                className="text-gray-400 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveRecord} className="flex-1 overflow-y-auto">
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Blood Pressure (e.g., 120/80)
                  </label>
                  <input
                    type="text"
                    value={recordForm.bloodPressure}
                    onChange={(e) => setRecordForm({ ...recordForm, bloodPressure: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    value={recordForm.weight}
                    onChange={(e) => setRecordForm({ ...recordForm, weight: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Temperature (°C)</label>
                  <input
                    type="number"
                    value={recordForm.temperature}
                    onChange={(e) => setRecordForm({ ...recordForm, temperature: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Fetal Heart Rate (bpm)</label>
                  <input
                    type="number"
                    value={recordForm.fetalHeartRate}
                    onChange={(e) => setRecordForm({ ...recordForm, fetalHeartRate: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Gestational Age (e.g., 24 weeks)
                  </label>
                  <input
                    type="text"
                    value={recordForm.gestationalAge}
                    onChange={(e) => setRecordForm({ ...recordForm, gestationalAge: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Clinical Notes</label>
                  <textarea
                    value={recordForm.clinicalNotes}
                    onChange={(e) => setRecordForm({ ...recordForm, clinicalNotes: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    rows={3}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Next Visit Date</label>
                  <input
                    type="date"
                    value={recordForm.nextVisitDate}
                    onChange={(e) => setRecordForm({ ...recordForm, nextVisitDate: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
              </div>

              <div className="sticky bottom-0 bg-white border-t border-gray-100 p-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="px-4 md:px-6 py-2 border rounded-lg font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingRecord}
                  className="px-4 md:px-6 py-2 bg-mamacare-dark text-white rounded-lg font-medium hover:bg-mamacare-dark/90 disabled:opacity-50 flex items-center gap-2"
                >
                  {isSavingRecord ? <Loader2 className="animate-spin" size={18} /> : null}
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FOLLOW-UP MODAL */}
      {isFollowUpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsFollowUpModalOpen(false)}
          ></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-100">
              <h2 className="text-lg font-bold">
                Create Follow-up for {followUpPatient?.mother?.fullName}
              </h2>
              <button
                onClick={() => setIsFollowUpModalOpen(false)}
                className="text-gray-400 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveFollowUp} className="flex-1 overflow-y-auto">
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Reason *</label>
                  <input
                    type="text"
                    required
                    value={followUpForm.reason}
                    onChange={(e) => setFollowUpForm({ ...followUpForm, reason: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    placeholder="e.g., Follow up after missed antenatal appointment"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={followUpForm.dueAt}
                    onChange={(e) => setFollowUpForm({ ...followUpForm, dueAt: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                  <p className="text-xs text-gray-400 mt-1">Must be a future date.</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
                  <textarea
                    value={followUpForm.notes}
                    onChange={(e) => setFollowUpForm({ ...followUpForm, notes: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    rows={3}
                  />
                </div>
              </div>

              <div className="sticky bottom-0 bg-white border-t border-gray-100 p-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsFollowUpModalOpen(false)}
                  className="px-4 md:px-6 py-2 border rounded-lg font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingFollowUp}
                  className="px-4 md:px-6 py-2 bg-mamacare-dark text-white rounded-lg font-medium hover:bg-mamacare-dark/90 disabled:opacity-50 flex items-center gap-2"
                >
                  {isSavingFollowUp ? <Loader2 className="animate-spin" size={18} /> : null}
                  Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}