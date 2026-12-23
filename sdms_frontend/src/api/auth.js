import apiClient from './client';
import { normalizeResponse, extractErrorMessage } from './normalize';

export async function registerUser(payload) {
  try {
    const res = await apiClient.post('/auth/register', payload);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function loginUser(payload) {
  try {
    const res = await apiClient.post('/auth/login', payload);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getMe() {
  try {
    const res = await apiClient.get('/auth/me');
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function updateMe(payload) {
  try {
    const res = await apiClient.put('/auth/me', payload);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}
