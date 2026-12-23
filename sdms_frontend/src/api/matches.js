import apiClient from './client';
import { normalizeResponse, extractErrorMessage } from './normalize';

export async function runMatchingForDonation(donationId) {
  try {
    const res = await apiClient.post(`/matches/run/${donationId}`);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getMatchesForNGO() {
  try {
    const res = await apiClient.get('/matches/ngo');
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function acceptMatch(matchId) {
  try {
    const res = await apiClient.put(`/matches/${matchId}/accept`);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function rejectMatch(matchId, reason) {
  try {
    const res = await apiClient.put(`/matches/${matchId}/reject`, { reason });
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}
