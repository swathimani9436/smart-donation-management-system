/**
 * SDMS Need-Based Matching Engine
 * ---------------------------------
 * Instead of a rigid if/else priority chain, this engine computes a
 * WEIGHTED SCORE for every (donation, need) pair across 5 dimensions,
 * then ranks candidates by total score. This is more realistic, more
 * explainable, and a much stronger talking point in interviews than
 * a simple filter chain.
 *
 * Weight distribution (must sum to 100):
 *   Category match   -> 35  (most important: wrong category = useless donation)
 *   Location match   -> 25  (logistics matter a lot)
 *   Priority match    -> 20  (urgent NGO needs should be served first)
 *   Quantity match    -> 12  (closer the donation qty is to need qty, better)
 *   Deadline match    -> 8   (sooner deadlines get a slight boost)
 */

const WEIGHTS = {
  CATEGORY: 35,
  LOCATION: 25,
  PRIORITY: 20,
  QUANTITY: 12,
  DEADLINE: 8,
};

const PRIORITY_RANK = { Critical: 4, High: 3, Medium: 2, Low: 1 };

/**
 * Score how well a donation's category matches a need's category.
 * Exact match = full score. (Kept binary for clarity / SRS compliance,
 * but structured so you could later plug in a category-similarity map.)
 */
function scoreCategory(donation, need) {
  return donation.category === need.category ? WEIGHTS.CATEGORY : 0;
}

/**
 * Score location proximity.
 * Same city = full score, same state (diff city) = half score, else 0.
 */
function scoreLocation(donation, need) {
  if (!donation.location || !need.location) return 0;
  if (donation.location.city?.toLowerCase() === need.location.city?.toLowerCase()) {
    return WEIGHTS.LOCATION;
  }
  if (donation.location.state?.toLowerCase() === need.location.state?.toLowerCase()) {
    return WEIGHTS.LOCATION * 0.5;
  }
  return 0;
}

/**
 * Score based on NGO's stated priority level.
 * Critical needs get matched first - this directly reflects FR5.3 in the SRS.
 */
function scorePriority(need) {
  const rank = PRIORITY_RANK[need.priority] || 1;
  return (rank / 4) * WEIGHTS.PRIORITY;
}

/**
 * Score how closely the donation quantity satisfies the need quantity.
 * A donation that exactly meets (or slightly exceeds) the requirement
 * scores highest. Wildly oversized or undersized donations score lower.
 */
function scoreQuantity(donation, need) {
  const donationQty = donation.quantity?.value || 0;
  const remainingNeed =
    (need.quantityRequired?.value || 0) - (need.quantityFulfilled?.value || 0);

  if (remainingNeed <= 0 || donationQty <= 0) return 0;

  const ratio = donationQty / remainingNeed;

  if (ratio >= 0.9 && ratio <= 1.5) {
    // Near-perfect fit
    return WEIGHTS.QUANTITY;
  } else if (ratio > 1.5) {
    // Donation much bigger than needed - still useful, partial credit
    return WEIGHTS.QUANTITY * 0.6;
  } else {
    // Donation smaller than needed - partial credit, scaled by how much it covers
    return WEIGHTS.QUANTITY * ratio;
  }
}

/**
 * Score based on deadline urgency. Needs with closer deadlines
 * get a slight boost so they're served in time.
 */
function scoreDeadline(need) {
  const now = new Date();
  const deadline = new Date(need.deadline);
  const daysLeft = (deadline - now) / (1000 * 60 * 60 * 24);

  if (daysLeft < 0) return 0; // expired
  if (daysLeft <= 3) return WEIGHTS.DEADLINE; // urgent
  if (daysLeft <= 7) return WEIGHTS.DEADLINE * 0.75;
  if (daysLeft <= 14) return WEIGHTS.DEADLINE * 0.5;
  return WEIGHTS.DEADLINE * 0.25;
}

/**
 * Compute the full score breakdown for a single donation-need pair.
 */
function computeMatchScore(donation, need) {
  const categoryScore = scoreCategory(donation, need);

  // Hard filter: if category doesn't match at all, don't bother scoring further.
  // This keeps the engine efficient and avoids nonsensical matches
  // (e.g. matching "Clothes" donation to a "Medicine" need just because of location).
  if (categoryScore === 0) {
    return {
      categoryScore: 0,
      locationScore: 0,
      priorityScore: 0,
      quantityScore: 0,
      deadlineScore: 0,
      totalScore: 0,
    };
  }

  const locationScore = scoreLocation(donation, need);
  const priorityScore = scorePriority(need);
  const quantityScore = scoreQuantity(donation, need);
  const deadlineScore = scoreDeadline(need);

  const totalScore =
    categoryScore + locationScore + priorityScore + quantityScore + deadlineScore;

  return {
    categoryScore: Math.round(categoryScore * 100) / 100,
    locationScore: Math.round(locationScore * 100) / 100,
    priorityScore: Math.round(priorityScore * 100) / 100,
    quantityScore: Math.round(quantityScore * 100) / 100,
    deadlineScore: Math.round(deadlineScore * 100) / 100,
    totalScore: Math.round(totalScore * 100) / 100,
  };
}

/**
 * Given one donation and a list of candidate needs, return the
 * needs ranked by match score (highest first). Filters out 0-score matches.
 */
function findBestMatches(donation, candidateNeeds, minScoreThreshold = 30) {
  const scored = candidateNeeds.map((need) => ({
    need,
    score: computeMatchScore(donation, need),
  }));

  return scored
    .filter((entry) => entry.score.totalScore >= minScoreThreshold)
    .sort((a, b) => b.score.totalScore - a.score.totalScore);
}

module.exports = {
  computeMatchScore,
  findBestMatches,
  WEIGHTS,
};
