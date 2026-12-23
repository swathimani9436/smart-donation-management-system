import apiClient from './client';
import { normalizeResponse, extractErrorMessage } from './normalize';

export async function getFraudOverview() {
  try {
    const res = await apiClient.get('/fraud/overview');
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getFraudBeneficiaries(params = {}) {
  try {
    const res = await apiClient.get('/fraud/beneficiaries', {
      params,
    });

    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getFraudUsers(params = {}) {
  try {
    const res = await apiClient.get('/fraud/users', {
      params,
    });

    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function reviewBeneficiaryFraud(id, payload) {
  try {
    const res = await apiClient.put(
      `/fraud/beneficiaries/${id}/review`,
      payload
    );

    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function reviewUserFraud(id, payload) {
  try {
    const res = await apiClient.put(
      `/fraud/users/${id}/review`,
      payload
    );

    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}