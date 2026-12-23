import apiClient from './client';
import { normalizeResponse, extractErrorMessage } from './normalize';

export async function getPendingNGOs() {
  try {
    const res = await apiClient.get('/admin/ngos/pending');
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

// payload: { decision: 'approved' | 'rejected', reason }
export async function verifyNGO(ngoId, payload) {
  try {
    const res = await apiClient.put(`/admin/ngos/${ngoId}/verify`, payload);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getAllUsers(params = {}) {
  try {
    const res = await apiClient.get('/admin/users', { params });
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function toggleUserActive(userId) {
  try {
    const res = await apiClient.put(`/admin/users/${userId}/toggle-active`);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

// NOTE: this endpoint returns { success, analytics } directly, with no
// "message" key, so normalizeResponse's flat-shape branch picks it up
// and payload will be { analytics: {...} }
export async function getAnalytics() {
  try {
    const res = await apiClient.get('/admin/analytics');
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

// Returns a CSV file blob, not JSON - handled differently from other calls
export async function exportDonationsCSV() {
  try {
    const res = await apiClient.get('/admin/reports/donations/csv', { responseType: 'blob' });
    return res.data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}
