import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Search,
  Filter,
  RefreshCw,
  Truck,
  UserCheck,
  PackageCheck,
  Trophy,
  CalendarCheck,
} from 'lucide-react';

import {
  getMyAllocations,
  confirmDelivery,
  runAllocationForDonation,
} from '../../api/allocations';
import { getMatchesForNGO } from '../../api/matches';

import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState, Spinner } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ScoreBar, { SCORE_COLORS } from '../../components/ui/ScoreBar';

const STATUS_OPTIONS = ['All', 'Allocated', 'DeliveryConfirmed'];

export default function NgoAllocations() {
  const { showToast } = useToast();

  const [allocations, setAllocations] = useState(null);
  const [acceptedMatches, setAcceptedMatches] = useState([]);
  const [actingId, setActingId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const load = async () => {
    try {
      const [allocationRes, matchRes] = await Promise.all([
        getMyAllocations(),
        getMatchesForNGO(),
      ]);

      setAllocations(
        allocationRes?.payload ||
          allocationRes?.data ||
          allocationRes?.allocations ||
          []
      );

      const matches =
        matchRes?.payload?.matches || matchRes?.matches || [];

      setAcceptedMatches(matches.filter((m) => m.status === 'Accepted'));
    } catch (err) {
      showToast(err.message || 'Unable to load allocations', 'error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredAllocations = useMemo(() => {
    if (!allocations) return [];

    const term = searchTerm.toLowerCase().trim();

    return allocations.filter((allocation) => {
      const beneficiaryName = allocation.beneficiary?.name || '';
      const beneficiaryId = allocation.beneficiary?.beneficiaryId || '';
      const donationTitle = allocation.donation?.title || '';
      const trackingId = allocation.donation?.trackingId || '';

      const matchesSearch =
        !term ||
        beneficiaryName.toLowerCase().includes(term) ||
        beneficiaryId.toLowerCase().includes(term) ||
        donationTitle.toLowerCase().includes(term) ||
        trackingId.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === 'All' || allocation.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [allocations, searchTerm, statusFilter]);

  const handleRunAllocation = async (donationId) => {
    setActingId(donationId);

    try {
      const res = await runAllocationForDonation(donationId);

      showToast(
        res?.message || 'Allocation engine completed successfully',
        'success'
      );

      await load();
    } catch (err) {
      showToast(err.message || 'Unable to run allocation engine', 'error');
    } finally {
      setActingId(null);
    }
  };

  const handleConfirm = async (id) => {
    setActingId(id);

    try {
      await confirmDelivery(id);
      showToast('Delivery confirmed successfully', 'success');
      await load();
    } catch (err) {
      showToast(err.message || 'Unable to confirm delivery', 'error');
    } finally {
      setActingId(null);
    }
  };

  if (allocations === null) return <PageLoader />;

  return (
    <div className="max-w-6xl">
      <section className="rounded-3xl bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-8 text-white shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-100">
              Fair Allocation Engine
            </p>

            <h1 className="text-3xl font-bold">Beneficiary Allocations</h1>

            <p className="mt-3 max-w-2xl text-emerald-100">
              Allocate accepted donations to verified beneficiaries using a
              transparent scoring model based on urgency, income vulnerability,
              location, request age, and previous assistance.
            </p>
          </div>

          <button
            onClick={load}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </section>

      {acceptedMatches.length > 0 && (
        <div className="mt-6 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-semibold text-forest-950">
            Accepted matches ready for allocation
          </h2>

          <p className="mt-1 text-sm text-forest-500">
            Run allocation to select the most suitable verified beneficiary.
          </p>

          <div className="mt-4 space-y-3">
            {acceptedMatches.map((match) => (
              <div
                key={match._id}
                className="flex flex-col gap-3 rounded-2xl border border-forest-100 bg-paper-50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-forest-900">
                    {match.donation?.title || 'Donation'}
                  </p>
                  <p className="text-xs text-forest-500">
                    Need: {match.need?.title || 'Need'} · Score:{' '}
                    {match.scoreBreakdown?.totalScore || 0}/100
                  </p>
                </div>

                <button
                  onClick={() => handleRunAllocation(match.donation?._id)}
                  disabled={actingId === match.donation?._id}
                  className="btn-primary"
                >
                  {actingId === match.donation?._id ? (
                    <Spinner size={16} className="text-white" />
                  ) : (
                    <Trophy size={16} />
                  )}
                  Run allocation
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-4 rounded-2xl border border-forest-100 bg-white p-4 shadow-sm lg:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
          />

          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by beneficiary, beneficiary ID, donation, tracking ID..."
            className="w-full rounded-xl border border-forest-100 bg-paper-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
          />
        </div>

        <div className="relative">
          <Filter
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-forest-100 bg-paper-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status === 'All' ? 'All statuses' : status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {filteredAllocations.length === 0 ? (
          <EmptyState
            title="No allocations yet"
            description="Accept a match and run allocation after at least one beneficiary is verified."
          />
        ) : (
          filteredAllocations.map((allocation) => (
            <AllocationCard
              key={allocation._id}
              allocation={allocation}
              actingId={actingId}
              onConfirm={handleConfirm}
              onView={() => setSelected(allocation)}
            />
          ))
        )}
      </div>

      <AllocationDetailsModal
        allocation={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}

function AllocationCard({ allocation, actingId, onConfirm, onView }) {
  const score = Number(allocation.scoreBreakdown?.totalScore || 0).toFixed(2);

  return (
    <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-sm transition hover:shadow-lg">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <UserCheck size={25} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-forest-950">
                {allocation.beneficiary?.name || 'Beneficiary'}
              </h2>

              <Badge value={allocation.status} />
            </div>

            <p className="mt-1 text-sm text-forest-500">
              {allocation.donation?.title || 'Donation'} ·{' '}
              {allocation.donation?.trackingId || 'No tracking ID'}
            </p>

            <div className="mt-4 grid gap-2 text-sm text-forest-600 sm:grid-cols-2">
              <Info icon={PackageCheck} text={allocation.beneficiary?.needCategory || 'Need category'} />
              <Info icon={Trophy} text={`Allocation score: ${score}/100`} />
              <Info icon={Truck} text={`Donation status: ${allocation.donation?.status || 'N/A'}`} />
              <Info icon={CalendarCheck} text={`Created: ${formatDate(allocation.createdAt)}`} />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button onClick={onView} className="btn-secondary">
            Details
          </button>

          {allocation.status === 'Allocated' && (
            <button
              onClick={() => onConfirm(allocation._id)}
              disabled={actingId === allocation._id}
              className="btn-primary"
            >
              {actingId === allocation._id ? (
                <Spinner size={16} className="text-white" />
              ) : (
                <CheckCircle2 size={16} />
              )}
              Confirm delivery
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 rounded-2xl bg-forest-50 p-4">
        <ScoreBar
          total={score}
          segments={[
            {
              label: 'Urgency',
              value: allocation.scoreBreakdown?.urgencyScore || 0,
              colorClass: SCORE_COLORS[0],
            },
            {
              label: 'Income vulnerability',
              value: allocation.scoreBreakdown?.incomeVulnerabilityScore || 0,
              colorClass: SCORE_COLORS[1],
            },
            {
              label: 'Request age',
              value: allocation.scoreBreakdown?.requestAgeScore || 0,
              colorClass: SCORE_COLORS[2],
            },
            {
              label: 'Location',
              value: allocation.scoreBreakdown?.locationScore || 0,
              colorClass: SCORE_COLORS[3],
            },
            {
              label: 'Prior assistance',
              value: allocation.scoreBreakdown?.previousAssistanceScore || 0,
              colorClass: SCORE_COLORS[4],
            },
          ]}
        />
      </div>
    </div>
  );
}

function AllocationDetailsModal({ allocation, onClose }) {
  if (!allocation) return null;

  return (
    <Modal isOpen={Boolean(allocation)} onClose={onClose} title="Allocation details">
      <div className="space-y-5">
        <section>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Beneficiary
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <Detail label="Name" value={allocation.beneficiary?.name} />
            <Detail label="Beneficiary ID" value={allocation.beneficiary?.beneficiaryId} />
            <Detail label="Need category" value={allocation.beneficiary?.needCategory} />
            <Detail label="Urgency" value={allocation.beneficiary?.urgencyLevel} />
            <Detail label="Risk level" value={allocation.beneficiary?.riskLevel} />
          </div>
        </section>

        <section>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Donation
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <Detail label="Donation" value={allocation.donation?.title} />
            <Detail label="Tracking ID" value={allocation.donation?.trackingId} />
            <Detail label="Category" value={allocation.donation?.category} />
            <Detail label="Donation status" value={allocation.donation?.status} />
          </div>
        </section>

        <section>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Scoring explanation
          </p>

          <div className="rounded-2xl bg-forest-50 p-4">
            <ScoreBar
              total={allocation.scoreBreakdown?.totalScore || 0}
              segments={[
                {
                  label: 'Urgency',
                  value: allocation.scoreBreakdown?.urgencyScore || 0,
                  colorClass: SCORE_COLORS[0],
                },
                {
                  label: 'Income vulnerability',
                  value: allocation.scoreBreakdown?.incomeVulnerabilityScore || 0,
                  colorClass: SCORE_COLORS[1],
                },
                {
                  label: 'Request age',
                  value: allocation.scoreBreakdown?.requestAgeScore || 0,
                  colorClass: SCORE_COLORS[2],
                },
                {
                  label: 'Location',
                  value: allocation.scoreBreakdown?.locationScore || 0,
                  colorClass: SCORE_COLORS[3],
                },
                {
                  label: 'Prior assistance',
                  value: allocation.scoreBreakdown?.previousAssistanceScore || 0,
                  colorClass: SCORE_COLORS[4],
                },
              ]}
            />
          </div>
        </section>

        {allocation.consideredBeneficiaries?.length > 0 && (
          <section>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-forest-400">
              Other candidates considered
            </p>

            <p className="text-sm text-forest-600">
              {allocation.consideredBeneficiaries.length} other eligible
              beneficiaries were considered and ranked by the allocation engine.
            </p>
          </section>
        )}
      </div>
    </Modal>
  );
}

function Info({ icon: Icon, text }) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={16} className="text-forest-400" />
      <span>{text}</span>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="label-text">{label}</p>
      <p className="mt-1 rounded-xl bg-forest-50 px-3 py-2 text-sm text-forest-800">
        {value || 'Not available'}
      </p>
    </div>
  );
}

function formatDate(date) {
  if (!date) return 'N/A';

  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}