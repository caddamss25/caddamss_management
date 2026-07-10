import { io } from 'socket.io-client';

// Initialize Socket.IO client
const socket = io(window.location.origin, {
  path: '/ws',
  transports: ['websocket'],
});

export default socket;
