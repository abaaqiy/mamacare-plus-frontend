import axiosClient from './axiosClient';

// --- FACILITIES ---
export const getFacilities = async () => {
  const response = await axiosClient.get('/facilities');
  return response.data;
};

export const createFacility = async (data: any) => {
  const response = await axiosClient.post('/facilities', data);
  return response.data;
};

export const updateFacility = async (id: string, data: any) => {
  const response = await axiosClient.patch(`/facilities/${id}`, data);
  return response.data;
};

export const deleteFacility = async (id: string) => {
  const response = await axiosClient.delete(`/facilities/${id}`);
  return response.data;
};

// --- WORKERS ---
export const getHealthcareWorkers = async () => {
  const response = await axiosClient.get('/healthcare-workers');
  return response.data;
};

export const createHealthcareWorker = async (data: any) => {
  const response = await axiosClient.post('/healthcare-workers', data);
  return response.data;
};

export const updateWorker = async (id: string, data: any) => {
  const response = await axiosClient.patch(`/healthcare-workers/${id}`, data);
  return response.data;
};

export const deleteWorker = async (id: string) => {
  const response = await axiosClient.delete(`/healthcare-workers/${id}`);
  return response.data;
};

// --- MOTHERS / PATIENTS ---
export const getAllMothers = async () => {
  const response = await axiosClient.get('/auth/mothers');
  return response.data;
};

export const assignMotherToFacility = async (motherId: string, facilityId: string) => {
  const response = await axiosClient.patch(`/auth/mothers/${motherId}/facility`, { facilityId });
  return response.data;
};

export const registerPatient = async (data: any) => {
  const response = await axiosClient.post('/auth/register', { ...data, role: 'MOTHER' });
  return response.data;
};

export const deleteMother = async (id: string) => {
  const response = await axiosClient.delete(`/auth/mothers/${id}`);
  return response.data;
};
export const registerAndOnboardWorker = async (data: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  facilityId: string;
  professionalRole: string;
}) => {
  // 1. Register the User
  const userResponse = await axiosClient.post('/auth/register', {
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    password: data.password,
    role: 'HEALTH_WORKER'
  });

  const userId = userResponse.data.user.id;

  // 2. Create the Healthcare Worker Profile
  const workerResponse = await axiosClient.post('/healthcare-workers', {
    userId: userId,
    facilityId: data.facilityId,
    professionalRole: data.professionalRole
  });

  return workerResponse.data;
};
export const getAllAppointments = async () => {
  const response = await axiosClient.get('/appointments/all');
  return response.data;
};