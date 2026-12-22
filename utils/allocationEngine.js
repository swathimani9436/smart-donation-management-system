
const WEIGHTS = {
  URGENCY: 30,
  INCOME: 25,
  REQUEST_AGE: 20,
  LOCATION: 15,
  PREVIOUS_ASSISTANCE: 10,
};

const URGENCY_RANK = { Critical: 4, High: 3, Medium: 2, Low: 1 };
const INCOME_RANK = { BPL: 4, Low: 3, 'Lower-Middle': 2, Middle: 1 };

function scoreUrgency(beneficiary) {
  const rank = URGENCY_RANK[beneficiary.urgencyLevel] || 1;
  return (rank / 4) * WEIGHTS.URGENCY;
}

function scoreIncomeVulnerability(beneficiary) {
  const rank = INCOME_RANK[beneficiary.incomeCategory] || 1;
  return (rank / 4) * WEIGHTS.INCOME;
}

function scoreRequestAge(beneficiary) {
  const daysWaiting = (Date.now() - new Date(beneficiary.createdAt).getTime()) / (1000 * 60 * 60 * 24);
  const ratio = Math.min(daysWaiting / 30, 1);
  return ratio * WEIGHTS.REQUEST_AGE;
}

function scoreLocation(beneficiary, donation) {
  if (!beneficiary.address || !donation.location) return 0;
  if (beneficiary.address.city?.toLowerCase() === donation.location.city?.toLowerCase()) {
    return WEIGHTS.LOCATION;
  }
  if (beneficiary.address.state?.toLowerCase() === donation.location.state?.toLowerCase()) {
    return WEIGHTS.LOCATION * 0.5;
  }
  return 0;
}

function scorePreviousAssistance(beneficiary) {
  if (!beneficiary.lastAssistanceDate) {
    return WEIGHTS.PREVIOUS_ASSISTANCE; 
  }
  const daysSince = (Date.now() - new Date(beneficiary.lastAssistanceDate).getTime()) / (1000 * 60 * 60 * 24);
  if (daysSince > 90) return WEIGHTS.PREVIOUS_ASSISTANCE;
  if (daysSince > 30) return WEIGHTS.PREVIOUS_ASSISTANCE * 0.5;
  return 0; 
}

function computeAllocationScore(beneficiary, donation) {
  const urgencyScore = scoreUrgency(beneficiary);
  const incomeVulnerabilityScore = scoreIncomeVulnerability(beneficiary);
  const requestAgeScore = scoreRequestAge(beneficiary);
  const locationScore = scoreLocation(beneficiary, donation);
  const previousAssistanceScore = scorePreviousAssistance(beneficiary);

  const totalScore =
    urgencyScore + incomeVulnerabilityScore + requestAgeScore + locationScore + previousAssistanceScore;

  return {
    urgencyScore: Math.round(urgencyScore * 100) / 100,
    incomeVulnerabilityScore: Math.round(incomeVulnerabilityScore * 100) / 100,
    requestAgeScore: Math.round(requestAgeScore * 100) / 100,
    locationScore: Math.round(locationScore * 100) / 100,
    previousAssistanceScore: Math.round(previousAssistanceScore * 100) / 100,
    totalScore: Math.round(totalScore * 100) / 100,
  };
}

function rankBeneficiariesForDonation(donation, eligibleBeneficiaries) {
  const scored = eligibleBeneficiaries.map((beneficiary) => ({
    beneficiary,
    score: computeAllocationScore(beneficiary, donation),
  }));

  return scored.sort((a, b) => b.score.totalScore - a.score.totalScore);
}

module.exports = { computeAllocationScore, rankBeneficiariesForDonation, WEIGHTS };