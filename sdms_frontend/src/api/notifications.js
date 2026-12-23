import apiClient from './client';
import { normalizeResponse, extractErrorMessage } from './normalize';

export async function getMyNotifications(params = {}) {
  try {
    const res = await apiClient.get('/notifications', { params });
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getUnreadNotificationCount() {
  try {
    const res = await apiClient.get('/notifications/unread-count');
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function markNotificationAsRead(notificationId) {
  try {
    const res = await apiClient.put(`/notifications/${notificationId}/read`);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function markAllNotificationsAsRead() {
  try {
    const res = await apiClient.put('/notifications/read-all');
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function deleteNotification(notificationId) {
  try {
    const res = await apiClient.delete(`/notifications/${notificationId}`);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}