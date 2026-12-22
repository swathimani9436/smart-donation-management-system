function computeRiskScore(beneficiary, recentDuplicatesCount = 0) {
  let risk = 0;
  const reasons = [];

  if (!beneficiary.proofDocumentUrl) {
    risk += 35;
    reasons.push('No proof document uploaded');
  }

  if (beneficiary.lastAssistanceDate) {
    const daysSinceLastAssistance =
      (Date.now() - new Date(beneficiary.lastAssistanceDate).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceLastAssistance < 30) {
      risk += 25;
      reasons.push('Received assistance within the last 30 days');
    }
  }

  if (recentDuplicatesCount > 0) {
    risk += Math.min(recentDuplicatesCount * 20, 40);
    reasons.push(`Matches ${recentDuplicatesCount} other beneficiary record(s) by phone/address`);
  }

  if (beneficiary.previousAssistanceCount > 5) {
    risk += 10;
    reasons.push('High number of previous assistance records');
  }

  risk = Math.min(risk, 100);

  return { riskScore: risk, reasons };
}

module.exports = { computeRiskScore };