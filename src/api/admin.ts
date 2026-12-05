import axiosClient from './axiosClient';

export const getFacilities = async () => {
  const response = await axiosClient.get('/facilities');
  return response.data;
};

export const createFacility = async (data: { 
  name: string; 
  facilityType: string;
  address: { city: string; lga: string; state: string }; 
  phone: string; 
  email: string;
}) => {
  const response = await axiosClient.post('/facilities', data);
  return response.data;
};

export const getHealthcareWorkers = async () => {
  const response = await axiosClient.get('/healthcare-workers');
  return response.data;
};

// UPDATE THIS FUNCTION
export const createHealthcareWorker = async (data: { 
  userId: string; 
  facilityId: string; 
  professionalRole: string; // <-- Added this
}) => {
  const response = await axiosClient.post('/healthcare-workers', data);
  return response.data;
};