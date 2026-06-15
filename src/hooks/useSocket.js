import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

export function useSocket(onTaskEvent) {
  const { user } = useAuth();
  const socketRef = useRef(null);

  useEffect(() => {
    if (!user?._id) return;

    const socket = io(SOCKET_URL, { withCredentials: true });
    socketRef.current = socket;

    // Join user's private room
    socket.on('connect', () => {
      socket.emit('join', user._id);
    });

    socket.on('task:created', (task) => onTaskEvent?.('created', task));
    socket.on('task:updated', (task) => onTaskEvent?.('updated', task));
    socket.on('task:deleted', ({ _id }) => onTaskEvent?.('deleted', { _id }));

    return () => {
      socket.disconnect();
    };
  }, [user?._id]);
}
