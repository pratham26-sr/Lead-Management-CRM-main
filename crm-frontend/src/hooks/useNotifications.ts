import { useState, useEffect, useCallback } from 'react';
import { NotificationService, type Notification } from '../services/notification.service';
import { realtimeService } from '../services/realtime.service';

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await NotificationService.unreadCount();
      setUnreadCount(res.data.count);
    } catch (err) {
      console.error('Failed to fetch unread count', err);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await NotificationService.list({ limit: 10 });
      setNotifications(res.data);
      await fetchUnreadCount();
    } catch (err) {
      console.error('Failed to fetch notifications list', err);
    } finally {
      setLoading(false);
    }
  }, [fetchUnreadCount]);

  const markAsRead = async (id: string) => {
    try {
      await NotificationService.markRead(id);
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (err) {
      console.error('Failed to mark notification read', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await NotificationService.markAllRead();
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications read', err);
    }
  };

  useEffect(() => {
    fetchNotifications();

    // 1. Establish SSE connection
    realtimeService.connect();

    // 2. Define event handler for real-time notifications
    const handleRealtimeEvent = (payload: any) => {
      // Optimistically insert into the list
      const newNotification: Notification = {
        id: `temp-${Date.now()}`,
        title: payload.title,
        message: payload.message,
        isRead: false,
        createdAt: new Date().toISOString(),
        ...payload
      };

      setNotifications((prev) => [newNotification, ...prev]);
      setUnreadCount((prev) => prev + 1);
      
      // We could also show a toast here if configured
      console.log('Realtime notification received:', payload);
    };

    // 3. Subscribe to events
    const unsubLeadCreated = realtimeService.subscribe('LEAD_CREATED', handleRealtimeEvent);
    const unsubLeadAssigned = realtimeService.subscribe('LEAD_ASSIGNED', handleRealtimeEvent);
    const unsubStatusChanged = realtimeService.subscribe('LEAD_STATUS_CHANGED', handleRealtimeEvent);
    const unsubActivityAdded = realtimeService.subscribe('ACTIVITY_ADDED', handleRealtimeEvent);

    return () => {
      unsubLeadCreated();
      unsubLeadAssigned();
      unsubStatusChanged();
      unsubActivityAdded();
      realtimeService.disconnect();
    };
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
  };
}
