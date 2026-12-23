import { useMemo, useState } from 'react';
import {
  Search,
  QrCode,
  Package,
  MapPin,
  Calendar,
  CheckCircle2,
  Clock,
  Truck,
  HeartHandshake,
} from 'lucide-react';

import {
  trackDonation,
  acknowledgeDonation,
} from '../../api/donations';

import { useToast } from '../../context/ToastContext';
import { Spinner, EmptyState } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';

const STAGES = [
  'Submitted',
  'Matched',
  'In Transit',
  'Delivered',
  'Acknowledged',
];

export default function TrackDonation() {
  const { showToast } = useToast();

  const [trackingId, setTrackingId] = useState('');
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAcknowledging, setIsAcknowledging] = useState(false);

  const donation = result?.donation || null;
  const history = result?.history || donation?.history || [];

  const currentStageIndex = useMemo(() => {
    if (!donation?.status) return -1;

    const index = STAGES.indexOf(donation.status);
    return index >= 0 ? index : 0;
  }, [donation]);

  const progressPercent =
    currentStageIndex >= 0
      ? Math.round(((currentStageIndex + 1) / STAGES.length) * 100)
      : 0;

  const handleSearch = async (e) => {
    e.preventDefault();

    if (!trackingId.trim()) {
      showToast('Please enter a tracking ID', 'error');
      return;
    }

    setIsLoading(true);

    try {
      const { payload } = await trackDonation(trackingId.trim());
      setResult(payload);
      showToast('Donation tracking details loaded', 'success');
    } catch (err) {
      showToast(err.message || 'Tracking ID not found', 'error');
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcknowledge = async () => {
    if (!donation?._id) return;

    try {
      setIsAcknowledging(true);

      await acknowledgeDonation(donation._id);

      showToast('Thank you! Donation acknowledged successfully.', 'success');

      const { payload } = await trackDonation(donation.trackingId);
      setResult(payload);
    } catch (err) {
      showToast(err.message || 'Unable to acknowledge delivery', 'error');
    } finally {
      setIsAcknowledging(false);
    }
  };

  return (
    <div className="max-w-6xl">
      <section className="rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 p-8 text-white shadow-xl">
        <div className="max-w-3xl">
          <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
            Donation Tracking Center
          </p>

          <h1 className="text-3xl font-bold">Track a donation</h1>

          <p className="mt-3 text-blue-100">
            Enter a tracking ID to view the donation journey from submission to
            final acknowledgement.
          </p>

          <form onSubmit={handleSearch} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              className="w-full rounded-2xl border border-white/20 bg-white px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-blue-300/40"
              placeholder="Example: SDMS-20260626-7GE3GU"
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
            />

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-blue-700 shadow-lg hover:bg-blue-50 disabled:opacity-70"
            >
              {isLoading ? <Spinner size={16} /> : <Search size={17} />}
              Track
            </button>
          </form>
        </div>
      </section>

      {!result && (
        <div className="mt-8">
          <EmptyState
            title="No tracking details loaded"
            description="Enter a valid SDMS tracking ID to view live donation status."
          />
        </div>
      )}

      {result && donation && (
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-forest-950">
                    {donation.title}
                  </h2>

                  <p className="mt-1 text-sm text-forest-500">
                    {donation.trackingId}
                  </p>
                </div>

                <Badge value={donation.status} />
              </div>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-forest-700">
                    Progress
                  </span>
                  <span className="font-semibold text-blue-700">
                    {progressPercent}%
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-forest-50">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <InfoCard
                  icon={Package}
                  label="Category"
                  value={donation.category}
                />
                <InfoCard
                  icon={Package}
                  label="Quantity"
                  value={`${donation.quantity?.value || 0} ${
                    donation.quantity?.unit || 'units'
                  }`}
                />
                <InfoCard
                  icon={MapPin}
                  label="Location"
                  value={`${donation.location?.city || 'Unknown'}, ${
                    donation.location?.state || 'Unknown'
                  }`}
                />
                <InfoCard
                  icon={Calendar}
                  label="Created on"
                  value={
                    donation.createdAt
                      ? new Date(donation.createdAt).toLocaleString()
                      : 'Not available'
                  }
                />
              </div>

              {donation.description && (
                <div className="mt-5 rounded-2xl bg-forest-50 p-4">
                  <p className="text-sm font-semibold text-forest-900">
                    Description
                  </p>
                  <p className="mt-1 text-sm text-forest-600">
                    {donation.description}
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-sm">
              <h3 className="font-display text-xl font-semibold text-forest-950">
                Tracking timeline
              </h3>

              <p className="mt-1 text-sm text-forest-500">
                Transparent lifecycle of the donation.
              </p>

              <div className="mt-6">
                {STAGES.map((stage, index) => {
                  const isDone = index <= currentStageIndex;
                  const historyEntry = history.find((h) => h.status === stage);

                  return (
                    <TimelineItem
                      key={stage}
                      stage={stage}
                      index={index}
                      isDone={isDone}
                      isLast={index === STAGES.length - 1}
                      historyEntry={historyEntry}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-forest-100 bg-white p-6 text-center shadow-sm">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <QrCode size={25} />
              </div>

              <h3 className="font-display text-lg font-semibold text-forest-950">
                Tracking QR
              </h3>

              <p className="mt-1 text-sm text-forest-500">
                Scan to open donation tracking.
              </p>

              {result.qrCode ? (
                <img
                  src={result.qrCode}
                  alt="Tracking QR code"
                  className="mx-auto mt-5 h-40 w-40 rounded-2xl border border-forest-100 p-2"
                />
              ) : (
                <div className="mt-5 rounded-2xl bg-forest-50 p-6 text-sm text-forest-500">
                  QR code not available.
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-sm">
              <h3 className="font-display text-lg font-semibold text-forest-950">
                Matched NGO
              </h3>

              {donation.matchedNGO ? (
                <div className="mt-4 space-y-2 text-sm text-forest-600">
                  <p>
                    <span className="font-semibold text-forest-900">NGO:</span>{' '}
                    {donation.matchedNGO?.name || donation.matchedNGO}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-forest-500">
                  This donation has not been matched with an NGO yet.
                </p>
              )}
            </div>

            {donation.status === 'Delivered' && (
              <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm">
                <h3 className="font-display text-lg font-semibold text-emerald-900">
                  Final Confirmation
                </h3>

                <p className="mt-2 text-sm text-emerald-700">
                  Your donation has been delivered successfully. Please
                  acknowledge completion to close the donation lifecycle.
                </p>

                <button
                  onClick={handleAcknowledge}
                  disabled={isAcknowledging}
                  className="btn-primary mt-5 w-full"
                >
                  {isAcknowledging
                    ? 'Acknowledging...'
                    : '✓ Acknowledge Delivery'}
                </button>
              </div>
            )}

            {donation.status === 'Acknowledged' && (
              <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm">
                <h3 className="font-display text-lg font-semibold text-emerald-900">
                  Donation Completed
                </h3>

                <p className="mt-2 text-sm text-emerald-700">
                  This donation has been acknowledged and the lifecycle is now
                  complete.
                </p>
              </div>
            )}

            {donation.images?.length > 0 && (
              <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-sm">
                <h3 className="font-display text-lg font-semibold text-forest-950">
                  Uploaded files
                </h3>

                <div className="mt-4 flex flex-wrap gap-2">
                  {donation.images.map((url, index) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      Open file {index + 1}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function InfoCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl bg-forest-50 p-4">
      <div className="mb-2 flex items-center gap-2 text-forest-500">
        <Icon size={16} />
        <p className="text-xs font-semibold uppercase tracking-wide">{label}</p>
      </div>
      <p className="text-sm font-semibold text-forest-900">
        {value || 'Not available'}
      </p>
    </div>
  );
}

function TimelineItem({ stage, index, isDone, isLast, historyEntry }) {
  const icons = {
    Submitted: Package,
    Matched: HeartHandshake,
    'In Transit': Truck,
    Delivered: CheckCircle2,
    Acknowledged: CheckCircle2,
  };

  const Icon = icons[stage] || Clock;

  return (
    <div className="relative flex gap-4 pb-8 last:pb-0">
      {!isLast && (
        <span
          className={`absolute left-5 top-11 h-full w-px ${
            isDone ? 'bg-blue-500' : 'bg-forest-100'
          }`}
        />
      )}

      <div
        className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          isDone
            ? 'bg-blue-600 text-white'
            : 'bg-forest-50 text-forest-300'
        }`}
      >
        <Icon size={18} />
      </div>

      <div>
        <p
          className={`font-semibold ${
            isDone ? 'text-forest-950' : 'text-forest-400'
          }`}
        >
          {index + 1}. {stage}
        </p>

        <p className="mt-1 text-sm text-forest-500">
          {historyEntry?.note || getStageDescription(stage)}
        </p>

        {historyEntry?.createdAt && (
          <p className="mt-1 text-xs text-forest-400">
            {new Date(historyEntry.createdAt).toLocaleString()}
          </p>
        )}
      </div>
    </div>
  );
}

function getStageDescription(stage) {
  const descriptions = {
    Submitted: 'Donation has been submitted by the donor.',
    Matched: 'Donation is matched with a suitable NGO need.',
    'In Transit': 'Donation is being moved toward delivery.',
    Delivered: 'Donation has reached the NGO or beneficiary.',
    Acknowledged: 'Delivery has been confirmed and closed.',
  };

  return descriptions[stage] || 'Status update recorded.';
}