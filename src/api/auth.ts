import axiosClient from './axiosClient';

export const loginUser = async (credentials: { email: string; password: string }) => {
  // Based on README: POST /auth/login
  const response = await axiosClient.post('/auth/login', credentials);
  return response.data;
};