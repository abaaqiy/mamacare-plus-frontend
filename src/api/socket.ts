import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const connectSocket = (): Socket | null => {
  if (socket?.connected) return socket;

  const token = localStorage.getItem('mamacare_token');
  if (!token) return null;

  // Strip /api/v1 from the base URL — WebSocket runs on the origin root
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');

  socket = io(origin, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};