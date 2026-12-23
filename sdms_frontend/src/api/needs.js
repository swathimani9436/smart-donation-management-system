import apiClient from './client';
import { normalizeResponse, extractErrorMessage } from './normalize';

export async function createNeed(payload) {
  try {
    const res = await apiClient.post('/needs', payload);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getMyNeeds() {
  try {
    const res = await apiClient.get('/needs/my');
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getAllNeeds(params = {}) {
  try {
    const res = await apiClient.get('/needs', { params });
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function updateNeed(needId, payload) {
  try {
    const res = await apiClient.put(`/needs/${needId}`, payload);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function deleteNeed(needId) {
  try {
    const res = await apiClient.delete(`/needs/${needId}`);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}
