import axiosClient from './axiosClient';

export const getMyConversations = async () => {
  const res = await axiosClient.get('/messaging/conversations');
  return res.data;
};

export const getConversationMessages = async (conversationId: string) => {
  const res = await axiosClient.get(`/messaging/conversations/${conversationId}/messages`);
  return res.data;
};

export const sendMessage = async (
  conversationId: string,
  body: string,
  replyToId?: string
) => {
  const res = await axiosClient.post(`/messaging/conversations/${conversationId}/messages`, {
    body,
    replyToId,
  });
  return res.data;
};