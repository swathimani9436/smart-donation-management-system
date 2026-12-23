import apiClient from './client';
import { normalizeResponse, extractErrorMessage } from './normalize';

export async function runAllocationForDonation(donationId) {
  try {
    const res = await apiClient.post(`/allocations/run/${donationId}`);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getMyAllocations() {
  try {
    const res = await apiClient.get('/allocations/ngo');
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function confirmDelivery(allocationId) {
  try {
    const res = await apiClient.put(`/allocations/${allocationId}/confirm-delivery`);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}
