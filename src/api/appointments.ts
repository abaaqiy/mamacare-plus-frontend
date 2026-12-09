import axiosClient from './axiosClient';

// --- Appointments ---

export const getWorkerAppointments = async () => {
  const response = await axiosClient.get('/appointments/worker-appointments');
  return response.data;
};

export const updateAppointmentStatus = async (appointmentId: string, status: string) => {
  const response = await axiosClient.patch(`/appointments/${appointmentId}/status`, { status });
  return response.data;
};

export const markAppointmentMissed = async (appointmentId: string, missedNote: string) => {
  const response = await axiosClient.patch(`/appointments/${appointmentId}/missed`, { missedNote });
  return response.data;
};

// ⚠️ VERIFY against appointment.routes.js — assumed PATCH /:id/cancel
export const cancelAppointment = async (appointmentId: string) => {
  const response = await axiosClient.patch(`/appointments/${appointmentId}/cancel`);
  return response.data;
};

// --- Mothers / Patients ---

export const getMyMothers = async () => {
  const response = await axiosClient.get('/healthcare-workers/my-mothers');
  return response.data;
};

// --- Follow-ups ---

export const createFollowUp = async (data: {
  motherId: string;
  appointmentId?: string;
  reason: string;
  dueAt: string;
  notes?: string;
}) => {
  const response = await axiosClient.post('/follow-ups', data);
  return response.data;
};

export const getWorkerFollowUps = async () => {
  const response = await axiosClient.get('/follow-ups/worker');
  return response.data;
};

export const getMotherFollowUps = async () => {
  const response = await axiosClient.get('/follow-ups/mother');
  return response.data;
};

export const updateFollowUp = async (
  followUpId: string,
  data: { status?: string; notes?: string; dueAt?: string }
) => {
  const response = await axiosClient.patch(`/follow-ups/${followUpId}`, data);
  return response.data;
};