import apiClient from './client';
import { normalizeResponse, extractErrorMessage } from './normalize';

export async function createDonation(payload) {
  try {
    const res = await apiClient.post('/donations', payload);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getMyDonations(params = {}) {
  try {
    const res = await apiClient.get('/donations/my', { params });
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getAllDonations(params = {}) {
  try {
    const res = await apiClient.get('/donations', { params });
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function trackDonation(trackingId) {
  try {
    const res = await apiClient.get(`/donations/track/${trackingId}`);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function updateDonationStatus(donationId, payload) {
  try {
    const res = await apiClient.put(`/donations/${donationId}/status`, payload);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function acknowledgeDonation(donationId) {
  try {
    const res = await apiClient.put(`/donations/${donationId}/acknowledge`);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function downloadDonationReceipt(donationId) {
  try {
    const res = await apiClient.get(`/donations/${donationId}/receipt`, {
      responseType: 'blob',
    });

    return res.data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}