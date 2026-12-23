
import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  Users,
  ShieldCheck,
  AlertTriangle,
  MapPin,
  Phone,
  Building2,
  UserCheck,
  HeartPulse,
  CalendarClock,
  FileText,
  X,
} from 'lucide-react';

import { getAllBeneficiaries } from '../../api/beneficiaries';
import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

const RISK_FILTERS = [
  { label: 'All risk levels', value: '' },
  { label: 'Critical risk only (75+)', value: '75' },
  { label: 'High risk and above (50+)', value: '50' },
  { label: 'Medium risk and above (25+)', value: '25' },
];

const STATUS_FILTERS = ['All', 'Pending', 'Verified', 'Rejected'];

export default function AdminBeneficiaryAudit() {
  const { showToast } = useToast();

  const [beneficiaries, setBeneficiaries] = useState(null);
  const [riskMin, setRiskMin] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBeneficiary, setSelectedBeneficiary] = useState(null);

  const load = (params = {}) => {
    getAllBeneficiaries(params)
      .then(({ payload }) =>
        setBeneficiaries(Array.isArray(payload) ? payload : [])
      )
      .catch((err) =>
        showToast(err.message || 'Unable to load beneficiaries', 'error')
      );
  };

  useEffect(() => {
    load();
  }, []);

  const filteredBeneficiaries = useMemo(() => {
    if (!beneficiaries) return [];

    const term = searchTerm.toLowerCase().trim();

    return beneficiaries.filter((b) => {
      const matchesSearch =
        !term ||
        b.name?.toLowerCase().includes(term) ||
        b.beneficiaryId?.toLowerCase().includes(term) ||
        b.phone?.toLowerCase().includes(term) ||
        b.needCategory?.toLowerCase().includes(term) ||
        b.location?.city?.toLowerCase().includes(term) ||
        b.registeredByNGO?.name?.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === 'All' ||
        b.verificationStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [beneficiaries, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const list = beneficiaries || [];

    return {
      total: list.length,
      verified: list.filter(
        (b) => b.verificationStatus === 'Verified'
      ).length,
      pending: list.filter(
        (b) => b.verificationStatus === 'Pending'
      ).length,
      highRisk: list.filter(
        (b) => Number(b.riskScore || 0) >= 50
      ).length,
    };
  }, [beneficiaries]);

  const handleRiskChange = (value) => {
    setRiskMin(value);
    load({ riskMin: value || undefined });
  };

  if (beneficiaries === null) return <PageLoader />;

  return (
    <div className="max-w-6xl">
      <section className="rounded-3xl bg-gradient-to-br from-amber-700 via-orange-700 to-slate-900 p-8 text-white shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-100">
              Risk & Verification Audit
            </p>

            <h1 className="text-3xl font-bold">
              Beneficiary Audit
            </h1>

            <p className="mt-3 max-w-2xl text-amber-100">
              Review beneficiaries registered by NGOs, monitor risk scores,
              and audit verification status across the SDMS platform.
            </p>
          </div>

          <button
            onClick={() => load({ riskMin: riskMin || undefined })}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-amber-700 hover:bg-amber-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Total beneficiaries"
          value={stats.total}
        />
        <StatCard
          icon={ShieldCheck}
          label="Verified"
          value={stats.verified}
          tone="positive"
        />
        <StatCard
          icon={CalendarClock}
          label="Pending review"
          value={stats.pending}
          tone="warning"
        />
        <StatCard
          icon={AlertTriangle}
          label="High risk"
          value={stats.highRisk}
          tone="danger"
        />
      </div>

      <div className="mt-6 grid gap-4 rounded-2xl border border-forest-100 bg-white p-4 shadow-sm lg:grid-cols-[1fr_230px_230px]">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
          />

          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, ID, NGO, phone, city, need..."
            className="w-full rounded-xl border border-forest-100 bg-paper-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-50"
          />
        </div>

        <select
          className="w-full rounded-xl border border-forest-100 bg-paper-50 px-4 py-3 text-sm outline-none transition focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-50"
          value={riskMin}
          onChange={(e) => handleRiskChange(e.target.value)}
        >
          {RISK_FILTERS.map((item) => (
            <option key={item.label} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          className="w-full rounded-xl border border-forest-100 bg-paper-50 px-4 py-3 text-sm outline-none transition focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-50"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {STATUS_FILTERS.map((status) => (
            <option key={status} value={status}>
              {status === 'All' ? 'All statuses' : status}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6">
        {filteredBeneficiaries.length === 0 ? (
          <EmptyState
            title="No beneficiaries found"
            description="Try changing the search term, risk filter, or verification filter."
          />
        ) : (
          <div className="grid gap-4">
            {filteredBeneficiaries.map((beneficiary) => (
              <BeneficiaryCard
                key={beneficiary._id}
                beneficiary={beneficiary}
                onView={() => setSelectedBeneficiary(beneficiary)}
              />
            ))}
          </div>
        )}
      </div>

      <BeneficiaryDetailsModal
        beneficiary={selectedBeneficiary}
        onClose={() => setSelectedBeneficiary(null)}
      />
    </div>
  );
}

function BeneficiaryCard({ beneficiary, onView }) {
  return (
    <div className="rounded-3xl border border-forest-100 bg-white p-5 shadow-sm transition hover:shadow-lg">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <UserCheck size={25} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-forest-950">
                {beneficiary.name}
              </h2>

              <Badge value={beneficiary.riskLevel || 'Risk'} />
              <Badge value={beneficiary.verificationStatus || 'Pending'} />
            </div>

            <p className="mt-1 text-sm text-forest-500">
              {beneficiary.beneficiaryId || 'No ID'} ·{' '}
              {beneficiary.needCategory || 'Need not set'}
            </p>

            <div className="mt-3 grid gap-2 text-sm text-forest-600 sm:grid-cols-2">
              <Info
                icon={Building2}
                text={beneficiary.registeredByNGO?.name || 'Unknown NGO'}
              />

              <Info
                icon={MapPin}
                text={`${beneficiary.location?.city || 'Unknown'}, ${
                  beneficiary.location?.state || 'Unknown'
                }`}
              />

              <Info
                icon={Phone}
                text={beneficiary.phone || 'No phone'}
              />

              <Info
                icon={HeartPulse}
                text={`Risk score: ${beneficiary.riskScore ?? 0}`}
              />
            </div>
          </div>
        </div>

        <button
          onClick={onView}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-forest-100 bg-white px-4 py-3 text-sm font-semibold text-forest-700 hover:bg-forest-50"
        >
          <FileText size={16} />
          Audit details
        </button>
      </div>
    </div>
  );
}

function BeneficiaryDetailsModal({ beneficiary, onClose }) {
  if (!beneficiary) return null;

  const timeline = beneficiary.timeline || [];

  return (
    <Modal
      isOpen={Boolean(beneficiary)}
      onClose={onClose}
      title="Beneficiary audit details"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge value={beneficiary.riskLevel || 'Risk'} />
          <Badge value={beneficiary.verificationStatus || 'Pending'} />
          <Badge value={beneficiary.status || 'Active'} />
        </div>

        <section>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Personal details
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <Detail label="Name" value={beneficiary.name} />
            <Detail label="Beneficiary ID" value={beneficiary.beneficiaryId} />
            <Detail label="Phone" value={beneficiary.phone} />
            <Detail label="Age" value={beneficiary.age} />
            <Detail label="Family size" value={beneficiary.familySize} />
            <Detail label="Income category" value={beneficiary.incomeCategory} />
          </div>
        </section>

        <section>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Need and risk profile
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <Detail label="Need category" value={beneficiary.needCategory} />
            <Detail label="Urgency level" value={beneficiary.urgencyLevel} />
            <Detail label="Risk score" value={beneficiary.riskScore} />
            <Detail label="Risk level" value={beneficiary.riskLevel} />
            <Detail
              label="Previous assistance count"
              value={beneficiary.previousAssistanceCount}
            />
            <Detail
              label="Last assistance date"
              value={formatDate(beneficiary.lastAssistanceDate)}
            />
          </div>
        </section>

        <section>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-forest-400">
            NGO and location
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <Detail
              label="Registered by NGO"
              value={beneficiary.registeredByNGO?.name}
            />
            <Detail
              label="City"
              value={beneficiary.location?.city}
            />
            <Detail
              label="State"
              value={beneficiary.location?.state}
            />
            <Detail
              label="Address"
              value={beneficiary.address}
            />
          </div>
        </section>

        <section>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Verification timeline
          </p>

          {timeline.length === 0 ? (
            <div className="rounded-2xl bg-forest-50 p-4 text-sm text-forest-500">
              No timeline entries available.
            </div>
          ) : (
            <div className="space-y-3">
              {timeline.map((entry, index) => (
                <div
                  key={`${entry.status}-${index}`}
                  className="rounded-2xl border border-forest-100 bg-paper-50 p-4"
                >
                  <p className="font-semibold text-forest-900">
                    {entry.status || 'Status update'}
                  </p>

                  <p className="mt-1 text-sm text-forest-600">
                    {entry.note || 'No note provided'}
                  </p>

                  {entry.createdAt && (
                    <p className="mt-1 text-xs text-forest-400">
                      {new Date(entry.createdAt).toLocaleString()}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex justify-end border-t border-forest-100 pt-4">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-xl border border-forest-100 px-4 py-2 text-sm font-semibold text-forest-700 hover:bg-forest-50"
          >
            <X size={16} />
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}

function StatCard({ icon: Icon, label, value, tone = 'neutral' }) {
  const toneClasses = {
    neutral: 'text-forest-600 bg-forest-50',
    warning: 'text-amber-700 bg-amber-50',
    positive: 'text-emerald-700 bg-emerald-50',
    danger: 'text-red-700 bg-red-50',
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

function Info({ icon: Icon, text }) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={16} className="text-forest-400" />
      <span>{text || 'Not available'}</span>
    </div>
  );
}

function Detail({ label, value }) {
  const displayValue =
    value && typeof value === 'object'
      ? value.fullAddress ||
        [value.city, value.state].filter(Boolean).join(', ') ||
        'Not available'
      : value ?? 'Not available';

  return (
    <div>
      <p className="label-text">{label}</p>
      <p className="mt-1 rounded-xl bg-forest-50 px-3 py-2 text-sm text-forest-800">
        {displayValue}
      </p>
    </div>
  );
}

function formatDate(date) {
  if (!date) return 'Not available';

  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
