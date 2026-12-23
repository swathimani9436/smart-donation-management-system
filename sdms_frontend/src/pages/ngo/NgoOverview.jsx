import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Heart,
  Users,
  ShieldCheck,
  PlusCircle,
  ArrowRight,
  PackageCheck,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { getMyNeeds } from '../../api/needs';
import { getMatchesForNGO } from '../../api/matches';
import { getMyBeneficiaries } from '../../api/beneficiaries';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';

export default function NgoOverview() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([getMyNeeds(), getMatchesForNGO(), getMyBeneficiaries()])
      .then(([needsRes, matchesRes, benRes]) => {
        setData({
          needs: needsRes?.payload?.needs || needsRes?.needs || [],
          matches: matchesRes?.payload?.matches || matchesRes?.matches || [],
          beneficiaries:
            benRes?.payload?.beneficiaries ||
            benRes?.beneficiaries ||
            benRes?.payload ||
            [],
        });
      })
      .catch((err) => showToast(err.message, 'error'));
  }, []);

  const isPending =
    !user?.verificationStatus || user.verificationStatus === 'pending';

  const stats = useMemo(() => {
    const needs = data?.needs || [];
    const matches = data?.matches || [];
    const beneficiaries = data?.beneficiaries || [];

    return {
      totalNeeds: needs.length,
      openNeeds: needs.filter((n) =>
        ['Open', 'Partially Fulfilled'].includes(n.status)
      ).length,
      fulfilledNeeds: needs.filter((n) => n.status === 'Fulfilled').length,
      pendingMatches: matches.filter((m) => m.status === 'Suggested').length,
      acceptedMatches: matches.filter((m) => m.status === 'Accepted').length,
      totalBeneficiaries: beneficiaries.length,
      verifiedBeneficiaries: beneficiaries.filter(
        (b) => b.verificationStatus === 'Verified'
      ).length,
      pendingVerification: beneficiaries.filter(
        (b) => b.verificationStatus === 'Pending'
      ).length,
    };
  }, [data]);

  if (isPending) {
    return (
      <div className="max-w-3xl">
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-8 shadow-sm">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Clock size={28} />
          </div>

          <h2 className="font-display text-2xl font-semibold text-amber-950">
            Verification pending
          </h2>

          <p className="mt-3 text-sm leading-6 text-amber-800">
            Your NGO account is awaiting admin verification. Once approved, you
            will be able to post needs, manage beneficiaries, review donation
            matches, and allocate resources.
          </p>

          <div className="mt-6 rounded-2xl bg-white/70 p-4 text-sm text-amber-800">
            Current status:{' '}
            <span className="font-semibold capitalize">
              {user?.verificationStatus || 'pending'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return <PageLoader />;

  return (
    <div className="max-w-6xl">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-8 text-white shadow-xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-100">
              NGO Operations Center
            </p>

            <h1 className="text-3xl font-bold">
              {user?.name || 'NGO Dashboard'}
            </h1>

            <p className="mt-3 max-w-2xl text-emerald-100">
              Manage public needs, verified beneficiaries, smart donation
              matches, and final allocation workflows from one dashboard.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/ngo/needs"
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-emerald-700 shadow-lg hover:bg-emerald-50"
            >
              <PlusCircle size={18} />
              Post need
            </Link>

            <Link
              to="/ngo/beneficiaries"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-white/20"
            >
              <Users size={18} />
              Add beneficiary
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ClipboardList} label="Total needs" value={stats.totalNeeds} />
        <StatCard icon={Clock} label="Open needs" value={stats.openNeeds} tone="warning" />
        <StatCard icon={Heart} label="Pending matches" value={stats.pendingMatches} tone="info" />
        <StatCard icon={Users} label="Beneficiaries" value={stats.totalBeneficiaries} />
        <StatCard icon={ShieldCheck} label="Verified beneficiaries" value={stats.verifiedBeneficiaries} tone="positive" />
        <StatCard icon={Clock} label="Pending verification" value={stats.pendingVerification} tone="warning" />
        <StatCard icon={PackageCheck} label="Accepted matches" value={stats.acceptedMatches} tone="positive" />
        <StatCard icon={CheckCircle2} label="Fulfilled needs" value={stats.fulfilledNeeds} tone="positive" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <RecentNeeds needs={data.needs} />
        <RecentMatches matches={data.matches} />
      </div>
    </div>
  );
}

function RecentNeeds({ needs }) {
  const recent = needs.slice(0, 5);

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-forest-950">
            Recent needs
          </h2>
          <p className="text-sm text-forest-500">
            Latest needs posted by your organization.
          </p>
        </div>

        <Link
          to="/ngo/needs"
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
        >
          View all <ArrowRight size={14} />
        </Link>
      </div>

      <div className="mt-4">
        {recent.length === 0 ? (
          <EmptyState
            title="No needs posted"
            description="Create your first public need to start receiving matches."
          />
        ) : (
          <div className="divide-y divide-forest-100">
            {recent.map((need) => (
              <div key={need._id} className="flex items-center justify-between py-4">
                <div>
                  <p className="font-semibold text-forest-900">{need.title}</p>
                  <p className="text-xs text-forest-500">
                    {need.category} · {need.quantityRequired?.value}{' '}
                    {need.quantityRequired?.unit}
                  </p>
                </div>
                <Badge value={need.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RecentMatches({ matches }) {
  const recent = matches.slice(0, 5);

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-forest-950">
            Recent matches
          </h2>
          <p className="text-sm text-forest-500">
            Suggested and accepted donation matches.
          </p>
        </div>

        <Link
          to="/ngo/matches"
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
        >
          View all <ArrowRight size={14} />
        </Link>
      </div>

      <div className="mt-4">
        {recent.length === 0 ? (
          <EmptyState
            title="No matches yet"
            description="Matches appear when donor submissions fit your posted needs."
          />
        ) : (
          <div className="divide-y divide-forest-100">
            {recent.map((match) => (
              <div key={match._id} className="flex items-center justify-between py-4">
                <div>
                  <p className="font-semibold text-forest-900">
                    {match.donation?.title || 'Donation match'}
                  </p>
                  <p className="text-xs text-forest-500">
                    Score: {match.scoreBreakdown?.totalScore || 0}/100
                  </p>
                </div>
                <Badge value={match.status} />
              </div>
            ))}
          </div>
        )}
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
      <p className="font-display text-2xl font-semibold text-forest-950">
        {value}
      </p>
      <p className="text-sm text-forest-500">{label}</p>
    </div>
  );
}