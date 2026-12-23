import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle,
  XCircle,
  Search,
  Building2,
  Mail,
  Phone,
  MapPin,
  FileText,
  RefreshCw,
  Eye,
} from 'lucide-react';
import { getPendingNGOs, verifyNGO } from '../../api/admin';
import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';

export default function AdminNgoVerification() {
  const { showToast } = useToast();

  const [ngos, setNgos] = useState(null);
  const [actingId, setActingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const load = () => {
    getPendingNGOs()
      .then(({ payload }) => setNgos(payload.ngos || []))
      .catch((err) => showToast(err.message, 'error'));
  };

  useEffect(load, []);

  const filteredNGOs = useMemo(() => {
    if (!ngos) return [];

    const term = searchTerm.toLowerCase().trim();
    if (!term) return ngos;

    return ngos.filter((ngo) =>
      ngo.name?.toLowerCase().includes(term) ||
      ngo.email?.toLowerCase().includes(term) ||
      ngo.phone?.toLowerCase().includes(term) ||
      ngo.ngoDetails?.registrationNumber?.toLowerCase().includes(term) ||
      ngo.location?.city?.toLowerCase().includes(term) ||
      ngo.location?.state?.toLowerCase().includes(term)
    );
  }, [ngos, searchTerm]);

  const handleDecision = async (ngoId, decision) => {
    const reason =
      decision === 'rejected'
        ? window.prompt('Reason for rejection (optional):') || ''
        : undefined;

    setActingId(ngoId);

    try {
      await verifyNGO(ngoId, { decision, reason });
      showToast(
        decision === 'approved'
          ? 'NGO approved successfully'
          : 'NGO rejected successfully',
        decision === 'approved' ? 'success' : 'info'
      );
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActingId(null);
    }
  };

  if (ngos === null) return <PageLoader />;

  return (
    <div className="max-w-6xl">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-2 inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Admin Review Center
          </p>

          <h1 className="font-display text-2xl font-semibold text-forest-950">
            NGO Verification
          </h1>

          <p className="mt-1 text-sm text-forest-500">
            Review NGO profile and uploaded documents before approval.
          </p>
        </div>

        <button
          onClick={load}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-forest-100 bg-white px-4 py-2 text-sm font-semibold text-forest-700 shadow-sm hover:bg-forest-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="mt-6 rounded-2xl border border-forest-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
            />

            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by NGO name, email, phone, city..."
              className="w-full rounded-xl border border-forest-100 bg-paper-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
            />
          </div>

          <div className="rounded-xl bg-forest-50 px-4 py-3 text-sm text-forest-700">
            <span className="font-semibold">{filteredNGOs.length}</span> pending NGO
            {filteredNGOs.length !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      <div className="mt-6">
        {filteredNGOs.length === 0 ? (
          <EmptyState
            title={searchTerm ? 'No matching NGOs' : 'No pending NGOs'}
            description={
              searchTerm
                ? 'Try changing your search term.'
                : 'All NGO registrations have been reviewed.'
            }
          />
        ) : (
          <div className="grid gap-5">
            {filteredNGOs.map((ngo) => (
              <NGOVerificationCard
                key={ngo._id}
                ngo={ngo}
                actingId={actingId}
                onApprove={() => handleDecision(ngo._id, 'approved')}
                onReject={() => handleDecision(ngo._id, 'rejected')}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function NGOVerificationCard({ ngo, actingId, onApprove, onReject }) {
  const isActing = actingId === ngo._id;
  const docs = ngo.ngoDetails || {};

  return (
    <div className="overflow-hidden rounded-2xl border border-forest-100 bg-white shadow-sm transition hover:shadow-lg">
      <div className="flex flex-col gap-5 p-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex-1">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Building2 size={26} />
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-semibold text-forest-950">
                  {ngo.name}
                </h2>

                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                  Pending Review
                </span>
              </div>

              <p className="mt-1 text-sm text-forest-500">
                {ngo.ngoDetails?.description || 'No description provided.'}
              </p>

              <div className="mt-4 grid gap-3 text-sm text-forest-600 sm:grid-cols-2">
                <InfoRow icon={Mail} text={ngo.email} />
                <InfoRow icon={Phone} text={ngo.phone} />
                <InfoRow
                  icon={MapPin}
                  text={`${ngo.location?.city || 'Unknown'}, ${
                    ngo.location?.state || 'Unknown'
                  }`}
                />
                <InfoRow
                  icon={FileText}
                  text={`Reg. No: ${
                    ngo.ngoDetails?.registrationNumber || 'Not provided'
                  }`}
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Pill label={ngo.ngoDetails?.organizationType || 'Organization'} />
                <Pill label={ngo.role || 'ngo'} />
                <Pill label={ngo.verificationStatus || 'pending'} />
              </div>

              <div className="mt-6 rounded-2xl border border-forest-100 bg-slate-50 p-4">
                <h3 className="mb-3 text-sm font-semibold text-forest-950">
                  Uploaded Documents
                </h3>

                <div className="grid gap-3 md:grid-cols-2">
                  <DocumentButton
                    title="Registration Certificate"
                    url={docs.registrationCertificateUrl}
                  />
                  <DocumentButton
                    title="Government / NGO Proof"
                    url={docs.proofDocumentUrl}
                  />
                  <DocumentButton title="Bank Proof" url={docs.bankProofUrl} />
                  <DocumentButton
                    title="80G / 12A Certificate"
                    url={docs.taxExemptionCertificateUrl}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 gap-2 lg:flex-col">
          <button
            onClick={onApprove}
            disabled={isActing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckCircle size={17} />
            {isActing ? 'Processing...' : 'Approve'}
          </button>

          <button
            onClick={onReject}
            disabled={isActing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <XCircle size={17} />
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}

function DocumentButton({ title, url }) {
  const openDocument = () => {
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="rounded-xl border border-forest-100 bg-white p-4">
      <p className="text-sm font-semibold text-forest-950">{title}</p>

      {url ? (
        <button
          type="button"
          onClick={openDocument}
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Eye size={15} />
          View Document
        </button>
      ) : (
        <span className="mt-3 inline-block rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">
          Not Uploaded
        </span>
      )}
    </div>
  );
}

function InfoRow({ icon: Icon, text }) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={16} className="text-forest-400" />
      <span>{text || 'Not available'}</span>
    </div>
  );
}

function Pill({ label }) {
  return (
    <span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-medium capitalize text-forest-700">
      {label}
    </span>
  );
}