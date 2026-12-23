/**
 * ScoreBar - the signature visual motif of this app.
 *
 * Every algorithmic decision in SDMS (donation-to-need matching,
 * beneficiary allocation, risk scoring) is explainable: a weighted sum
 * of named components. Rather than just printing "Score: 82/100" and
 * burying the reasoning in a tooltip, this renders the breakdown as a
 * segmented horizontal bar with a legend - so the explainability that
 * is core to the project's value proposition is something a recruiter
 * or interviewer can SEE at a glance, not just read about.
 *
 * segments: [{ label, value, max, colorClass }]
 * total: the summed score (0-100)
 */
export default function ScoreBar({ segments, total, size = 'md' }) {
  const height = size === 'sm' ? 'h-1.5' : 'h-2.5';

  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-xs font-medium text-forest-600 uppercase tracking-wide">Match score</span>
        <span className="font-display font-semibold text-forest-900 tabular-nums">
          {total}
          <span className="text-xs text-forest-400">/100</span>
        </span>
      </div>
      <div className={`flex w-full overflow-hidden rounded-full bg-forest-50 ${height}`}>
        {segments.map((seg, i) => (
          <div
            key={i}
            className={seg.colorClass}
            style={{ width: `${seg.value}%` }}
            title={`${seg.label}: ${seg.value.toFixed(1)} pts`}
          />
        ))}
      </div>
      {size !== 'sm' && (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {segments.map((seg, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${seg.colorClass}`} />
              <span className="text-xs text-forest-500">
                {seg.label} <span className="font-mono text-forest-700">{seg.value.toFixed(1)}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Color palette assigned consistently to score dimensions across the app
export const SCORE_COLORS = [
  'bg-forest-600',
  'bg-amber-400',
  'bg-forest-400',
  'bg-clay-400',
  'bg-forest-800',
];
