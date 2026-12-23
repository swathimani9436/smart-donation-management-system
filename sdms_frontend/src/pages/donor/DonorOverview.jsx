import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Package,
  CheckCircle2,
  ArrowRight,
  Clock,
  Truck,
  PlusCircle,
  Search,
  QrCode,
} from 'lucide-react';
import { getMyDonations } from '../../api/donations';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';

export default function DonorOverview() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [donations, setDonations] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    getMyDonations()
      .then(({ payload }) => setDonations(payload.donations || []))
      .catch((err) => showToast(err.message, 'error'));
  }, []);

  const stats = useMemo(() => {
    const list = donations || [];

    return {
      total: list.length,
      matched: list.filter((d) => d.status === 'Matched').length,
      inTransit: list.filter((d) => d.status === 'In Transit').length,
      delivered: list.filter((d) => d.status === 'Delivered').length,
      acknowledged: list.filter((d) => d.status === 'Acknowledged').length,
      active: list.filter((d) => !['Acknowledged', 'Cancelled'].includes(d.status)).length,
    };
  }, [donations]);

  const filteredDonations = useMemo(() => {
    if (!donations) return [];

    const term = searchTerm.toLowerCase().trim();
    if (!term) return donations;

    return donations.filter((d) =>
      d.title?.toLowerCase().includes(term) ||
      d.category?.toLowerCase().includes(term) ||
      d.status?.toLowerCase().includes(term) ||
      d.trackingId?.toLowerCase().includes(term)
    );
  }, [donations, searchTerm]);

  if (donations === null) return <PageLoader />;

  return (
    <div className="max-w-6xl">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 p-8 text-white shadow-xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
              Donor Impact Center
            </p>

            <h1 className="text-3xl font-bold">
              Welcome back, {user?.name?.split(' ')[0] || 'Donor'}
            </h1>

            <p className="mt-3 max-w-2xl text-blue-100">
              Track how your donations move from submission to matched NGO needs,
              verified beneficiaries, and final delivery confirmation.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/donor/donations"
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-blue-700 shadow-lg hover:bg-blue-50"
            >
              <PlusCircle size={18} />
              Create donation
            </Link>

            <Link
              to="/donor/track"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-white/20"
            >
              <QrCode size={18} />
              Track donation
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={Package} label="Total donations" value={stats.total} />
        <StatCard icon={Heart} label="Matched" value={stats.matched} tone="info" />
        <StatCard icon={Truck} label="In transit" value={stats.inTransit} tone="warning" />
        <StatCard icon={Clock} label="Delivered" value={stats.delivered} tone="neutral" />
        <StatCard icon={CheckCircle2} label="Acknowledged" value={stats.acknowledged} tone="positive" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-forest-900">
                Recent donations
              </h2>
              <p className="text-sm text-forest-500">
                Monitor your latest donation activity and tracking status.
              </p>
            </div>

            <Link
              to="/donor/donations"
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              View all <ArrowRight size={14} />
            </Link>
          </div>

          <div className="mt-4 rounded-2xl border border-forest-100 bg-white p-4 shadow-sm">
            <div className="relative mb-4">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
              />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search donations by title, status, category, tracking ID..."
                className="w-full rounded-xl border border-forest-100 bg-paper-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
              />
            </div>

            {filteredDonations.length === 0 ? (
              <EmptyState
                title={searchTerm ? 'No matching donations' : 'No donations yet'}
                description={
                  searchTerm
                    ? 'Try another search term.'
                    : 'Once you submit a donation, it will appear here with live tracking.'
                }
              />
            ) : (
              <div className="divide-y divide-forest-100">
                {filteredDonations.slice(0, 6).map((donation) => (
                  <DonationRow key={donation._id} donation={donation} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-lg font-semibold text-forest-900">
            Donation journey
          </h2>

          <p className="mt-1 text-sm text-forest-500">
            Every donation follows a transparent lifecycle.
          </p>

          <div className="mt-5 space-y-4">
            {['Submitted', 'Matched', 'In Transit', 'Delivered', 'Acknowledged'].map(
              (step, index) => (
                <div key={step} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                      {index + 1}
                    </div>
                    {index !== 4 && <div className="h-8 w-px bg-forest-100" />}
                  </div>

                  <div>
                    <p className="font-semibold text-forest-900">{step}</p>
                    <p className="text-xs text-forest-500">
                      {getJourneyDescription(step)}
                    </p>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DonationRow({ donation }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold text-forest-900">{donation.title}</p>
        <p className="mt-1 text-xs text-forest-500">
          {donation.trackingId} · {donation.category} · {donation.quantity?.value}{' '}
          {donation.quantity?.unit}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Badge value={donation.status} />

        <Link
          to="/donor/track"
          className="rounded-xl border border-forest-100 px-3 py-2 text-xs font-semibold text-forest-700 hover:bg-forest-50"
        >
          Track
        </Link>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone = 'neutral' }) {
  const toneClasses = {
    neutral: 'text-forest-600 bg-forest-50',
    warning: 'text-amber-700 bg-amber-50',
    positive: 'text-emerald-700 bg-emerald-50',
    info: 'text-blue-700 bg-blue-50',
  }[tone];

  return (
    <div className="card p-5">
      <div className={`mb-3 inline-flex rounded-xl p-2 ${toneClasses}`}>
        <Icon size={18} />
      </div>
      <p className="font-display text-2xl font-semibold text-forest-950">{value}</p>
      <p className="text-sm text-forest-500">{label}</p>
    </div>
  );
}

function getJourneyDescription(step) {
  const descriptions = {
    Submitted: 'Donation details are recorded by the donor.',
    Matched: 'System matches donation with an NGO need.',
    'In Transit': 'Donation is being moved toward delivery.',
    Delivered: 'NGO receives or distributes the donation.',
    Acknowledged: 'Final delivery is confirmed and closed.',
  };

  return descriptions[step];
}