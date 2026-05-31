import api from './axios';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  linkType: string | null;
  linkId: string | null;
  createdAt: string;
}

export const NotificationService = {
  list: async (params?: { page?: number; limit?: number; isRead?: boolean }) => {
    const response = await api.get<{ data: Notification[]; meta: any }>('/notifications', { params });
    return response.data;
  },

  unreadCount: async () => {
    const response = await api.get<{ data: { count: number } }>('/notifications/unread-count');
    return response.data;
  },

  markRead: async (id: string) => {
    const response = await api.patch<{ data: Notification }>('/notifications/' + id + '/read');
    return response.data;
  },

  markAllRead: async () => {
    const response = await api.patch<{ data: { count: number } }>('/notifications/read-all');
    return response.data;
  },
};
