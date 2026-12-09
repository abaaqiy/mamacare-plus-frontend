import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const connectSocket = (): Socket | null => {
  // Return existing socket even if still connecting — do NOT recreate.
  // Recreating on every call caused each render to spawn a new socket,
  // putting sender and receiver in different rooms and breaking typing broadcasts.
  if (socket) return socket;

  const token = localStorage.getItem('mamacare_token');
  if (!token) return null;

  // Strip /api/v1 — WebSocket connects to origin root, not the API base
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');

  socket = io(origin, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    autoConnect: true,
  });

  // Expose for debugging — remove in production if desired
  if (typeof window !== 'undefined') {
    (window as any).__mamacareSocket = socket;
  }

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
  if (typeof window !== 'undefined') {
    delete (window as any).__mamacareSocket;
  }
};