import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Eye,
  Search,
  Filter,
  Package,
  MapPin,
  User,
  Target,
  RefreshCw,
} from 'lucide-react';

import { getMatchesForNGO, acceptMatch, rejectMatch } from '../../api/matches';
import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState, Spinner } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ScoreBar, { SCORE_COLORS } from '../../components/ui/ScoreBar';

const STATUS_OPTIONS = ['All', 'Suggested', 'Accepted', 'Rejected', 'Matched'];

export default function NgoMatches() {
  const { showToast } = useToast();

  const [matches, setMatches] = useState(null);
  const [actingId, setActingId] = useState(null);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const load = () => {
    getMatchesForNGO()
      .then((res) => {
        setMatches(res?.payload?.matches || res?.matches || []);
      })
      .catch((err) => showToast(err.message || 'Unable to load matches', 'error'));
  };

  useEffect(() => {
    load();
  }, []);

  const filteredMatches = useMemo(() => {
    if (!matches) return [];

    return matches.filter((match) => {
      const term = searchTerm.toLowerCase().trim();

      const donationTitle = match.donation?.title || '';
      const needTitle = match.need?.title || '';
      const donorName = match.donor?.name || '';
      const trackingId = match.donation?.trackingId || '';

      const matchesSearch =
        !term ||
        donationTitle.toLowerCase().includes(term) ||
        needTitle.toLowerCase().includes(term) ||
        donorName.toLowerCase().includes(term) ||
        trackingId.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === 'All' || match.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [matches, searchTerm, statusFilter]);

  const handleAccept = async (matchId) => {
    setActingId(matchId);

    try {
      await acceptMatch(matchId);
      showToast('Match accepted. Donation is now assigned to your need.', 'success');
      load();
    } catch (err) {
      showToast(err.message || 'Unable to accept match', 'error');
    } finally {
      setActingId(null);
    }
  };

  const handleReject = async (matchId) => {
    const reason =
      window.prompt('Reason for rejecting this match?', 'Not suitable for our current needs') ||
      'Not suitable for our current needs';

    setActingId(matchId);

    try {
      await rejectMatch(matchId, reason);
      showToast('Match rejected', 'info');
      load();
    } catch (err) {
      showToast(err.message || 'Unable to reject match', 'error');
    } finally {
      setActingId(null);
    }
  };

  if (matches === null) return <PageLoader />;

  return (
    <div className="max-w-6xl">
      <section className="rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 p-8 text-white shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
              Smart Matching Engine
            </p>

            <h1 className="text-3xl font-bold">Suggested Matches</h1>

            <p className="mt-3 max-w-2xl text-blue-100">
              Review AI-style ranked donation suggestions based on category,
              location, priority, quantity, and deadline fit.
            </p>
          </div>

          <button
            onClick={load}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </section>

      <div className="mt-6 grid gap-4 rounded-2xl border border-forest-100 bg-white p-4 shadow-sm lg:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
          />

          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by donation, need, donor, or tracking ID..."
            className="w-full rounded-xl border border-forest-100 bg-paper-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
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
            className="w-full rounded-xl border border-forest-100 bg-paper-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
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
        {filteredMatches.length === 0 ? (
          <EmptyState
            title={matches.length === 0 ? 'No matches yet' : 'No matching results'}
            description={
              matches.length === 0
                ? "When the matching engine finds a donation that fits one of your needs, it'll appear here for your review."
                : 'Try changing your search or filter.'
            }
          />
        ) : (
          filteredMatches.map((match) => (
            <MatchCard
              key={match._id}
              match={match}
              actingId={actingId}
              onAccept={handleAccept}
              onReject={handleReject}
              onView={() => setSelectedMatch(match)}
            />
          ))
        )}
      </div>

      <MatchDetailsModal
        match={selectedMatch}
        onClose={() => setSelectedMatch(null)}
      />
    </div>
  );
}

function MatchCard({ match, actingId, onAccept, onReject, onView }) {
  const score = getScore(match);

  return (
    <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-sm transition hover:shadow-lg">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Package size={25} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-forest-950">
                {match.donation?.title || 'Donation match'}
              </h2>
              <Badge value={match.status} />
            </div>

            <p className="mt-1 text-sm text-forest-500">
              Matches need:{' '}
              <span className="font-semibold text-forest-700">
                {match.need?.title || 'Need not available'}
              </span>
            </p>

            <div className="mt-4 grid gap-2 text-sm text-forest-600 sm:grid-cols-2">
              <Info icon={User} text={`Donor: ${match.donor?.name || 'Unknown'}`} />
              <Info icon={Target} text={`Score: ${score}/100`} />
              <Info
                icon={Package}
                text={`${match.donation?.quantity?.value || 0} ${
                  match.donation?.quantity?.unit || 'units'
                }`}
              />
              <Info
                icon={MapPin}
                text={`${match.donation?.location?.city || 'Unknown'}, ${
                  match.donation?.location?.state || 'Unknown'
                }`}
              />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            onClick={onView}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-forest-100 bg-white px-4 py-3 text-sm font-semibold text-forest-700 hover:bg-forest-50"
          >
            <Eye size={16} />
            Details
          </button>

          {match.status === 'Suggested' && (
            <>
              <button
                onClick={() => onReject(match._id)}
                disabled={actingId === match._id}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-70"
              >
                <XCircle size={16} />
                Reject
              </button>

              <button
                onClick={() => onAccept(match._id)}
                disabled={actingId === match._id}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-70"
              >
                {actingId === match._id ? (
                  <Spinner size={16} className="text-white" />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                Accept
              </button>
            </>
          )}
        </div>
      </div>

      <div className="mt-5 rounded-2xl bg-forest-50 p-4">
        <ScoreBar
          total={score}
          segments={[
            {
              label: 'Category',
              value: match.scoreBreakdown?.categoryScore || 0,
              colorClass: SCORE_COLORS[0],
            },
            {
              label: 'Location',
              value: match.scoreBreakdown?.locationScore || 0,
              colorClass: SCORE_COLORS[1],
            },
            {
              label: 'Priority',
              value: match.scoreBreakdown?.priorityScore || 0,
              colorClass: SCORE_COLORS[2],
            },
            {
              label: 'Quantity',
              value: match.scoreBreakdown?.quantityScore || 0,
              colorClass: SCORE_COLORS[3],
            },
            {
              label: 'Deadline',
              value: match.scoreBreakdown?.deadlineScore || 0,
              colorClass: SCORE_COLORS[4],
            },
          ]}
        />
      </div>
    </div>
  );
}

function MatchDetailsModal({ match, onClose }) {
  if (!match) return null;

  return (
    <Modal isOpen={Boolean(match)} onClose={onClose} title="Match details">
      <div className="space-y-5">
        <section>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Donation
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <Detail label="Title" value={match.donation?.title} />
            <Detail label="Category" value={match.donation?.category} />
            <Detail
              label="Quantity"
              value={`${match.donation?.quantity?.value || 0} ${
                match.donation?.quantity?.unit || 'units'
              }`}
            />
            <Detail label="Tracking ID" value={match.donation?.trackingId} />
            <Detail
              label="Location"
              value={`${match.donation?.location?.city || 'Unknown'}, ${
                match.donation?.location?.state || 'Unknown'
              }`}
            />
            <Detail label="Condition" value={match.donation?.condition} />
          </div>
        </section>

        <section>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-forest-400">
            NGO Need
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <Detail label="Need title" value={match.need?.title} />
            <Detail label="Priority" value={match.need?.priority} />
            <Detail
              label="Required"
              value={`${match.need?.quantityRequired?.value || 0} ${
                match.need?.quantityRequired?.unit || 'units'
              }`}
            />
            <Detail
              label="Deadline"
              value={
                match.need?.deadline
                  ? new Date(match.need.deadline).toLocaleDateString()
                  : 'Not available'
              }
            />
          </div>
        </section>

        <section>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Score breakdown
          </p>

          <div className="rounded-2xl bg-forest-50 p-4">
            <ScoreBar
              total={getScore(match)}
              segments={[
                {
                  label: 'Category',
                  value: match.scoreBreakdown?.categoryScore || 0,
                  colorClass: SCORE_COLORS[0],
                },
                {
                  label: 'Location',
                  value: match.scoreBreakdown?.locationScore || 0,
                  colorClass: SCORE_COLORS[1],
                },
                {
                  label: 'Priority',
                  value: match.scoreBreakdown?.priorityScore || 0,
                  colorClass: SCORE_COLORS[2],
                },
                {
                  label: 'Quantity',
                  value: match.scoreBreakdown?.quantityScore || 0,
                  colorClass: SCORE_COLORS[3],
                },
                {
                  label: 'Deadline',
                  value: match.scoreBreakdown?.deadlineScore || 0,
                  colorClass: SCORE_COLORS[4],
                },
              ]}
            />
          </div>
        </section>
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

function getScore(match) {
  return Number(match.scoreBreakdown?.totalScore || match.totalScore || 0).toFixed(2);
}