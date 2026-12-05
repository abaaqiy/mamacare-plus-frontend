import axiosClient from './axiosClient';

export const getWorkerAppointments = async () => {
  const response = await axiosClient.get('/appointments/worker-appointments');
  return response.data;
};

export const updateAppointmentStatus = async (appointmentId: string, status: string) => {
  const response = await axiosClient.patch(`/appointments/${appointmentId}/status`, { status });
  return response.data;
};

export const getMyMothers = async () => {
  const response = await axiosClient.get('/healthcare-workers/my-mothers');
  return response.data;
};

export const markAppointmentMissed = async (appointmentId: string, missedNote: string) => {
  const response = await axiosClient.patch(`/appointments/${appointmentId}/missed`, { missedNote });
  return response.data;
};

// FIXED: Changed dueDate to dueAt
export const createFollowUp = async (data: { 
  motherId: string; 
  appointmentId: string; 
  reason: string; 
  dueAt: string; 
  notes: string; 
}) => {
  const response = await axiosClient.post('/follow-ups', data);
  return response.data;
};