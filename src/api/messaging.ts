import axiosClient from './axiosClient';

export const getMyConversations = async () => {
  const response = await axiosClient.get('/messaging/conversations');
  return response.data;
};

export const getConversationMessages = async (conversationId: string) => {
  const response = await axiosClient.get(`/messaging/conversations/${conversationId}`);
  return response.data;
};

export const sendMessage = async (conversationId: string, body: string) => {
  const response = await axiosClient.post(`/messaging/conversations/${conversationId}/messages`, { body });
  return response.data;
};

export const markMessagesAsRead = async (conversationId: string) => {
  const response = await axiosClient.patch(`/messaging/conversations/${conversationId}/read`);
  return response.data;
};