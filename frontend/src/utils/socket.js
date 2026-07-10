import { io } from 'socket.io-client';

// Adjust the URL as needed for backend
const socket = io(import.meta.env.VITE_BACKEND_URL || '/', {
  path: '/ws/socket.io',
  transports: ['websocket'],
});

export default socket;
