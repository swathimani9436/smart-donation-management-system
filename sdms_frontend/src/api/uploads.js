import apiClient from './client';
import { normalizeResponse, extractErrorMessage } from './normalize';

async function uploadFile(path, file, extraFields = {}) {
  const formData = new FormData();
  formData.append('file', file);

  Object.entries(extraFields).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  });

  try {
    const res = await apiClient.post(path, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return normalizeResponse(res.data);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export const uploadDonationImageGeneric = (file) =>
  uploadFile('/upload/donation-image', file);

export const uploadBeneficiaryDocumentGeneric = (file) =>
  uploadFile('/upload/beneficiary-document', file);

export const uploadNGODocumentGeneric = (file) =>
  uploadFile('/upload/ngo-document', file);

export const uploadNGODocument = (file, documentType) =>
  uploadFile('/upload/ngo-document', file, {
    documentType,
  });

export const uploadBeneficiaryDocument = (
  beneficiaryId,
  file,
  documentCategory = 'identityProof',
  documentType
) =>
  uploadFile(`/upload/beneficiary/${beneficiaryId}/document`, file, {
    documentCategory,
    documentType,
  });

export const uploadDonationImage = (donationId, file) =>
  uploadFile(`/upload/donation/${donationId}/image`, file);