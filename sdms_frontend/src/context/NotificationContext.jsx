import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const NotificationContext = createContext(null);

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [socket, setSocket] = useState(null);
  const [latestNotification, setLatestNotification] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user?._id) return undefined;

    const socketInstance = io(API_BASE_URL, {
      transports: ['websocket'],
    });

    socketInstance.on('connect', () => {
      socketInstance.emit('join', user._id);
    });

    socketInstance.on('notification:update', (payload) => {
      if (payload?.unreadCount !== undefined) {
        setUnreadCount(payload.unreadCount);
      }

      if (payload?.notification) {
        setLatestNotification(payload.notification);

        if (payload.notification?.title) {
          showToast(payload.notification.title, 'info');
        }
      }
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
      setSocket(null);
    };
  }, [user?._id, showToast]);

  const value = useMemo(
    () => ({
      socket,
      latestNotification,
      unreadCount,
      setUnreadCount,
    }),
    [socket, latestNotification, unreadCount]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  return useContext(NotificationContext);
}