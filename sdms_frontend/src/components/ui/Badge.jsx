/**
 * A single badge component used everywhere a status/risk/priority word
 * needs a visual treatment: donation status, need priority, beneficiary
 * verification status, risk level, allocation status. Keeping ONE
 * component with a tone map (instead of one-off colored spans scattered
 * through the app) is what makes the whole UI feel coherent.
 */
const TONE_MAP = {
  neutral: 'bg-forest-50 text-forest-700 border-forest-200',
  positive: 'bg-forest-100 text-forest-800 border-forest-300',
  warning: 'bg-amber-100 text-amber-800 border-amber-300',
  danger: 'bg-clay-50 text-clay-600 border-clay-400',
  info: 'bg-paper-200 text-forest-600 border-forest-200',
};

// Maps real backend enum values to a visual tone. Centralizing this means
// adding a new status anywhere only requires one line here.
const VALUE_TONE = {
  // Donation / Need / Match / Allocation statuses
  Submitted: 'info',
  Verified: 'positive',
  Matched: 'positive',
  Scheduled: 'info',
  'In Transit': 'warning',
  Delivered: 'positive',
  Acknowledged: 'positive',
  Cancelled: 'danger',
  Open: 'info',
  'Partially Fulfilled': 'warning',
  Fulfilled: 'positive',
  Expired: 'danger',
  Suggested: 'info',
  Accepted: 'positive',
  Rejected: 'danger',
  Completed: 'positive',
  Allocated: 'positive',
  DeliveryConfirmed: 'positive',
  Active: 'positive',
  Inactive: 'neutral',
  // Priority / urgency
  Critical: 'danger',
  High: 'warning',
  Medium: 'info',
  Low: 'neutral',
  // Verification
  Pending: 'warning',
  Approved: 'positive',
  'Document Verified': 'info',
  'Field Visit Completed': 'info',
  // Risk levels
  'Low Risk': 'positive',
  'Medium Risk': 'warning',
  'High Risk': 'danger',
  'Critical Risk': 'danger',
  // NGO verification
  approved: 'positive',
  rejected: 'danger',
  pending: 'warning',
};

export default function Badge({ value, tone }) {
  const resolvedTone = tone || VALUE_TONE[value] || 'neutral';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_MAP[resolvedTone]}`}
    >
      {value}
    </span>
  );
}
