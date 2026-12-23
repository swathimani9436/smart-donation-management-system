import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  Users,
  Building2,
  UserX,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Ban,
  Search,
} from 'lucide-react';

import {
  getFraudOverview,
  reviewBeneficiaryFraud,
  reviewUserFraud,
} from '../../api/fraud';

import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';

export default function AdminFraudDashboard() {
  const { showToast } = useToast();

  const [fraud, setFraud] = useState(null);
  const [search, setSearch] = useState('');
  const [actingId, setActingId] = useState(null);

  const load = () => {
    getFraudOverview()
      .then((res) => setFraud(res?.payload?.fraud || res?.fraud))
      .catch((err) =>
        showToast(err.message || 'Unable to load fraud dashboard', 'error')
      );
  };

  useEffect(() => {
    load();
  }, []);

  const summary = fraud?.summary || {};
  const beneficiaries = fraud?.queues?.reviewBeneficiaries || [];
  const users = fraud?.queues?.reviewUsers || [];

  const filteredBeneficiaries = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return beneficiaries;

    return beneficiaries.filter((item) => {
      return (
        item.name?.toLowerCase().includes(term) ||
        item.phone?.toLowerCase().includes(term) ||
        item.beneficiaryId?.toLowerCase().includes(term) ||
        item.registeredByNGO?.name?.toLowerCase().includes(term)
      );
    });
  }, [beneficiaries, search]);

  const filteredUsers = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return users;

    return users.filter((item) => {
      return (
        item.name?.toLowerCase().includes(term) ||
        item.email?.toLowerCase().includes(term) ||
        item.phone?.toLowerCase().includes(term) ||
        item.registrationId?.toLowerCase().includes(term) ||
        item.role?.toLowerCase().includes(term)
      );
    });
  }, [users, search]);

  const handleBeneficiaryReview = async (id, decision) => {
    setActingId(id);

    try {
      await reviewBeneficiaryFraud(id, {
        decision,
        notes:
          decision === 'clear'
            ? 'Fraud flags reviewed and cleared by admin.'
            : 'Beneficiary rejected after fraud review.',
      });

      showToast('Beneficiary fraud review updated', 'success');
      load();
    } catch (err) {
      showToast(err.message || 'Unable to update review', 'error');
    } finally {
      setActingId(null);
    }
  };

  const handleUserReview = async (id, decision) => {
    setActingId(id);

    try {
      await reviewUserFraud(id, {
        decision,
        notes:
          decision === 'clear'
            ? 'User fraud flags reviewed and cleared by admin.'
            : decision === 'block'
            ? 'User blocked due to fraud risk.'
            : 'User unblocked by admin.',
      });

      showToast('User fraud review updated', 'success');
      load();
    } catch (err) {
      showToast(err.message || 'Unable to update review', 'error');
    } finally {
      setActingId(null);
    }
  };

  if (!fraud) return <PageLoader />;

  return (
    <div className="max-w-7xl">
      <section className="rounded-3xl bg-gradient-to-br from-red-700 via-rose-700 to-slate-950 p-8 text-white shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-red-100">
              Admin Risk Control
            </p>

            <h1 className="text-3xl font-bold">Fraud Monitoring Center</h1>

            <p className="mt-3 max-w-3xl text-red-100">
              Detect suspicious donors, risky NGOs, duplicate beneficiaries,
              missing verification documents, and manual review cases.
            </p>
          </div>

          <button
            onClick={load}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Suspicious donors"
          value={summary.suspiciousDonors || 0}
        />
        <StatCard
          icon={Building2}
          label="Suspicious NGOs"
          value={summary.suspiciousNGOs || 0}
        />
        <StatCard
          icon={ShieldAlert}
          label="Risky beneficiaries"
          value={summary.suspiciousBeneficiaries || 0}
        />
        <StatCard
          icon={UserX}
          label="Blocked accounts"
          value={summary.blockedAccounts || 0}
        />
        <StatCard
          icon={AlertTriangle}
          label="Duplicate phones"
          value={summary.duplicatePhoneBeneficiaries || 0}
          tone="warning"
        />
        <StatCard
          icon={AlertTriangle}
          label="Duplicate addresses"
          value={summary.duplicateAddressBeneficiaries || 0}
          tone="warning"
        />
        <StatCard
          icon={ShieldAlert}
          label="High risk beneficiaries"
          value={summary.highRiskBeneficiaries || 0}
          tone="danger"
        />
        <StatCard
          icon={ShieldAlert}
          label="High risk users"
          value={summary.highRiskUsers || 0}
          tone="danger"
        />
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-red-400 focus:bg-white focus:ring-4 focus:ring-red-50"
            placeholder="Search beneficiary, donor, NGO, phone, email, registration ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-950">
            Beneficiary Manual Review Queue
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Beneficiaries flagged by duplicate checks, missing documents, or high risk score.
          </p>

          <div className="mt-5 space-y-4">
            {filteredBeneficiaries.length === 0 ? (
              <EmptyState
                title="No beneficiary fraud cases"
                description="There are no beneficiary records requiring manual review."
              />
            ) : (
              filteredBeneficiaries.map((item) => (
                <BeneficiaryRiskCard
                  key={item._id}
                  item={item}
                  actingId={actingId}
                  onClear={() => handleBeneficiaryReview(item._id, 'clear')}
                  onReject={() => handleBeneficiaryReview(item._id, 'reject')}
                />
              ))
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-950">
            Donor / NGO Manual Review Queue
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Users flagged for suspicious donor activity, NGO verification risk, or duplicate records.
          </p>

          <div className="mt-5 space-y-4">
            {filteredUsers.length === 0 ? (
              <EmptyState
                title="No user fraud cases"
                description="There are no donor or NGO records requiring manual review."
              />
            ) : (
              filteredUsers.map((item) => (
                <UserRiskCard
                  key={item._id}
                  item={item}
                  actingId={actingId}
                  onClear={() => handleUserReview(item._id, 'clear')}
                  onBlock={() => handleUserReview(item._id, 'block')}
                  onUnblock={() => handleUserReview(item._id, 'unblock')}
                />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone = 'neutral' }) {
  const toneClasses = {
    neutral: 'text-red-700 bg-red-50',
    warning: 'text-amber-700 bg-amber-50',
    danger: 'text-rose-700 bg-rose-50',
  }[tone];

  return (
    <div className="card p-5">
      <div className={`mb-3 inline-flex rounded-xl p-2 ${toneClasses}`}>
        <Icon size={18} />
      </div>

      <p className="font-display text-2xl font-semibold text-slate-950">
        {value}
      </p>

      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}

function BeneficiaryRiskCard({ item, actingId, onClear, onReject }) {
  const isActing = actingId === item._id;
  const flags = item.fraud?.fraudFlags || [];

  return (
    <div className="rounded-2xl border border-red-100 bg-red-50/40 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-slate-950">{item.name}</h3>
            <Badge value={item.fraud?.riskLevel || item.riskLevel || 'Risk'} />
            <Badge value={item.verificationStatus || 'Pending'} />
          </div>

          <p className="mt-1 text-sm text-slate-500">
            {item.beneficiaryId} · {item.phone} · Registered by{' '}
            {item.registeredByNGO?.name || 'Unknown NGO'}
          </p>

          <p className="mt-2 text-sm font-semibold text-red-700">
            Risk Score: {item.fraud?.riskScore ?? item.riskScore ?? 0}/100
          </p>

          {flags.length > 0 && (
            <div className="mt-3 space-y-1">
              {flags.map((flag) => (
                <p key={flag} className="text-sm text-slate-700">
                  • {flag}
                </p>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 gap-2">
          <button
            onClick={onClear}
            disabled={isActing}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <CheckCircle2 size={16} />
            Clear
          </button>

          <button
            onClick={onReject}
            disabled={isActing}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            <XCircle size={16} />
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}

function UserRiskCard({ item, actingId, onClear, onBlock, onUnblock }) {
  const isActing = actingId === item._id;
  const flags = item.fraud?.fraudFlags || [];

  return (
    <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-slate-950">{item.name}</h3>
            <Badge value={item.role || 'user'} />
            <Badge value={item.fraud?.riskLevel || 'Risk'} />
            <Badge value={item.isActive ? 'Active' : 'Inactive'} />
          </div>

          <p className="mt-1 text-sm text-slate-500">
            {item.registrationId || 'No ID'} · {item.email} · {item.phone}
          </p>

          <p className="mt-2 text-sm font-semibold text-amber-700">
            Risk Score: {item.fraud?.riskScore ?? 0}/100
          </p>

          {flags.length > 0 && (
            <div className="mt-3 space-y-1">
              {flags.map((flag) => (
                <p key={flag} className="text-sm text-slate-700">
                  • {flag}
                </p>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            onClick={onClear}
            disabled={isActing}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <CheckCircle2 size={16} />
            Clear
          </button>

          {item.isActive ? (
            <button
              onClick={onBlock}
              disabled={isActing}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              <Ban size={16} />
              Block
            </button>
          ) : (
            <button
              onClick={onUnblock}
              disabled={isActing}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <CheckCircle2 size={16} />
              Unblock
            </button>
          )}
        </div>
      </div>
    </div>
  );
}