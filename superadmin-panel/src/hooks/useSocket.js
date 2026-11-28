import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

export function useSocket(onEvents = {}) {
  const socketRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('superadmin_token');
    if (!token) return;

    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      auth: { token },
    });
    socketRef.current = socket;

    Object.entries(onEvents).forEach(([event, handler]) => {
      if (typeof handler === 'function') {
        socket.on(event, handler);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return socketRef.current;
}
