import axiosClient from './axiosClient';

// Get all conversations for the logged-in user (works for both Patient and Doctor)
export const getMyConversations = async () => {
  const response = await axiosClient.get('/messaging/conversations');
  return response.data;
};

// Get the specific messages inside a conversation
export const getConversationMessages = async (conversationId: string) => {
  const response = await axiosClient.get(`/messaging/conversations/${conversationId}`);
  return response.data;
};

// Send a new message
export const sendMessage = async (
  conversationId: string,
  body: string,
  replyTo?: string
) => {
  const response = await axiosClient.post(
    `/messaging/conversations/${conversationId}/messages`,
    { body, replyTo }
  );
  return response.data;
};

// Create a new conversation (We need this if they haven't chatted before)
export const createConversation = async (motherId?: string, healthcareWorkerId?: string) => {
  const response = await axiosClient.post('/messaging/conversations', { motherId, healthcareWorkerId });
  return response.data;
};