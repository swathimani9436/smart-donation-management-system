const getRiskLevel = (score) => {
  if (score >= 75) return 'Critical';
  if (score >= 50) return 'High';
  if (score >= 25) return 'Medium';
  return 'Low';
};

const detectBeneficiaryFraud = ({
  beneficiary,
  duplicatePhoneCount = 0,
  duplicateAddressCount = 0,
  previousAssistanceCount = 0,
}) => {
  let score = 0;
  const flags = [];

  if (!beneficiary.documents?.aadhaarUrl) {
    score += 25;
    flags.push('Aadhaar / government ID proof missing');
  }

  if (!beneficiary.documents?.incomeProofUrl) {
    score += 20;
    flags.push('Income certificate / BPL proof missing');
  }

  if (!beneficiary.documents?.addressProofUrl) {
    score += 15;
    flags.push('Address proof missing');
  }

  if (duplicatePhoneCount > 0) {
    score += 30;
    flags.push('Duplicate phone number found');
  }

  if (duplicateAddressCount >= 2) {
    score += 25;
    flags.push('Multiple beneficiaries registered with same address');
  }

  if (previousAssistanceCount >= 3) {
    score += 20;
    flags.push('Beneficiary has received assistance multiple times');
  }

  if (beneficiary.incomeCategory === 'Middle') {
    score += 10;
    flags.push('Income category requires additional review');
  }

  if (beneficiary.urgencyLevel === 'Critical') {
    score += 10;
    flags.push('Critical urgency marked; field verification recommended');
  }

  const finalScore = Math.min(score, 100);

  return {
    riskScore: finalScore,
    riskLevel: getRiskLevel(finalScore),
    fraudFlags: flags,
    requiresManualReview: finalScore >= 50,
  };
};

const detectDonorFraud = ({
  recentDonationCount = 0,
  duplicatePhoneCount = 0,
  cancelledDonationCount = 0,
}) => {
  let score = 0;
  const flags = [];

  if (recentDonationCount >= 5) {
    score += 30;
    flags.push('Multiple donations submitted in short period');
  }

  if (duplicatePhoneCount > 1) {
    score += 25;
    flags.push('Phone number linked with multiple donor accounts');
  }

  if (cancelledDonationCount >= 3) {
    score += 20;
    flags.push('Repeated cancelled donations');
  }

  const finalScore = Math.min(score, 100);

  return {
    riskScore: finalScore,
    riskLevel: getRiskLevel(finalScore),
    fraudFlags: flags,
    requiresManualReview: finalScore >= 50,
  };
};

const detectNGOFraud = ({
  ngo,
  pendingDeliveryCount = 0,
  rejectedBeneficiaryCount = 0,
  unconfirmedAllocations = 0,
}) => {
  let score = 0;
  const flags = [];

  if (!ngo?.isVerified || ngo?.verificationStatus !== 'approved') {
    score += 40;
    flags.push('NGO is not admin verified');
  }

  if (!ngo?.ngoDetails?.registrationNumber) {
    score += 30;
    flags.push('NGO registration number missing');
  }

  if (!ngo?.ngoDetails?.proofDocumentUrl) {
    score += 25;
    flags.push('NGO proof document missing');
  }

  if (pendingDeliveryCount >= 5) {
    score += 25;
    flags.push('Multiple donations pending delivery confirmation');
  }

  if (rejectedBeneficiaryCount >= 5) {
    score += 20;
    flags.push('High number of rejected beneficiary records');
  }

  if (unconfirmedAllocations >= 3) {
    score += 20;
    flags.push('Multiple allocations without delivery confirmation');
  }

  const finalScore = Math.min(score, 100);

  return {
    riskScore: finalScore,
    riskLevel: getRiskLevel(finalScore),
    fraudFlags: flags,
    requiresManualReview: finalScore >= 50,
  };
};

module.exports = {
  getRiskLevel,
  detectBeneficiaryFraud,
  detectDonorFraud,
  detectNGOFraud,
};