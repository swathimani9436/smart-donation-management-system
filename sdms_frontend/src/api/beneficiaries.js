import apiClient from './client';
import { normalizeResponse, extractErrorMessage } from './normalize';

// payload: { name, age, phone, address:{city,state,fullAddress}, familySize,
//            incomeCategory, needCategory, urgencyLevel, proofDocumentUrl,
//            assignedVolunteer:{name,phone,notes} }
export async function registerBeneficiary(payload) {
  try {
    const res = await apiClient.post('/beneficiaries', payload);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getMyBeneficiaries(params = {}) {
  try {
    const res = await apiClient.get('/beneficiaries/my', { params });
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

// payload: { decision: 'Verified' | 'Rejected', notes, verificationStage }
// verificationStage only matters when decision is 'Verified': one of
// 'Document Verified' | 'Field Visit Completed' | 'Approved'
export async function verifyBeneficiary(beneficiaryId, payload) {
  try {
    const res = await apiClient.put(`/beneficiaries/${beneficiaryId}/verify`, payload);
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getAllBeneficiaries(params = {}) {
  try {
    const res = await apiClient.get('/beneficiaries', { params });
    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}
