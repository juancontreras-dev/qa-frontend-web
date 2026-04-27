/**
 * Calculate the global score as the arithmetic mean of non-null agent scores.
 * @param {Array<{ agentScore: number|null }>} agentResults - Agent result objects
 * @returns {number|null} Global score (0–100) or null if no valid scores
 */
const calculateGlobalScore = (agentResults) => {
  const validScores = agentResults
    .map((r) => r.agentScore)
    .filter((score) => score !== null && score !== undefined);

  if (validScores.length === 0) return null;

  const sum = validScores.reduce((acc, score) => acc + score, 0);
  return parseFloat((sum / validScores.length).toFixed(2));
};

/**
 * Aggregate severity counts across all agent results.
 * @param {Array<{ findings: Array<{ severity: string }> }>} agentResults - Agent results with findings
 * @returns {{ critical: number, high: number, medium: number, low: number, informative: number }}
 */
const aggregateSeverityCounts = (agentResults) => {
  const counts = { critical: 0, high: 0, medium: 0, low: 0, informative: 0 };

  for (const result of agentResults) {
    if (!result.findings) continue;
    for (const finding of result.findings) {
      const severity = finding.severity;
      if (counts[severity] !== undefined) {
        counts[severity]++;
      }
    }
  }

  return counts;
};

module.exports = { calculateGlobalScore, aggregateSeverityCounts };
