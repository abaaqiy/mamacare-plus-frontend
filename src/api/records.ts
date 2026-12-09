import axiosClient from './axiosClient';

export const createRecord = async (data: any) => {
  const response = await axiosClient.post('/maternal-records', data);
  return response.data;
};

export const getMyRecords = async () => {
  const response = await axiosClient.get('/maternal-records/my-records');
  return response.data;
};

export const getWorkerRecords = async () => {
  const response = await axiosClient.get('/maternal-records/worker-records');
  return response.data;
};