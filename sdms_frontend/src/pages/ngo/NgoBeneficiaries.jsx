import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Plus,
  Upload,
  Search,
  Users,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Phone,
  MapPin,
  HeartPulse,
  FileText,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

import {
  getMyBeneficiaries,
  registerBeneficiary,
  verifyBeneficiary,
} from '../../api/beneficiaries';
import { uploadBeneficiaryDocument } from '../../api/uploads';
import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState, Spinner } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

const INCOME_CATEGORIES = ['BPL', 'Low', 'Lower-Middle', 'Middle'];
const NEED_CATEGORIES = [
  'Food',
  'Clothes',
  'Books',
  'Medicine',
  'Furniture',
  'Electronics',
  'Money',
  'Other',
];
const URGENCY = ['Critical', 'High', 'Medium', 'Low'];
const STATUS_FILTERS = ['All', 'Pending', 'Verified', 'Rejected'];

export default function NgoBeneficiaries() {
  const { showToast } = useToast();

  const [beneficiaries, setBeneficiaries] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const load = () => {
    getMyBeneficiaries()
      .then((res) => {
        setBeneficiaries(
          res?.payload?.beneficiaries ||
            res?.beneficiaries ||
            res?.payload ||
            []
        );
      })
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

    return beneficiaries.filter((beneficiary) => {
      const matchesSearch =
        !term ||
        beneficiary.name?.toLowerCase().includes(term) ||
        beneficiary.beneficiaryId?.toLowerCase().includes(term) ||
        beneficiary.phone?.toLowerCase().includes(term) ||
        beneficiary.needCategory?.toLowerCase().includes(term) ||
        beneficiary.address?.city?.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === 'All' ||
        beneficiary.verificationStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [beneficiaries, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const list = beneficiaries || [];

    return {
      total: list.length,
      verified: list.filter((b) => b.verificationStatus === 'Verified').length,
      pending: list.filter((b) => b.verificationStatus === 'Pending').length,
      highRisk: list.filter((b) => Number(b.riskScore || 0) >= 50).length,
    };
  }, [beneficiaries]);

  if (beneficiaries === null) return <PageLoader />;

  return (
    <div className="max-w-6xl">
      <section className="rounded-3xl bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-8 text-white shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-100">
              Beneficiary Management
            </p>

            <h1 className="text-3xl font-bold">Beneficiaries</h1>

            <p className="mt-3 max-w-2xl text-emerald-100">
              Register beneficiaries, upload proof documents, verify eligibility,
              and track risk-scored assistance records.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={load}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20"
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <Plus size={17} />
              Register beneficiary
            </button>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total beneficiaries" value={stats.total} />
        <StatCard icon={ShieldCheck} label="Verified" value={stats.verified} tone="positive" />
        <StatCard icon={Clock} label="Pending review" value={stats.pending} tone="warning" />
        <StatCard icon={AlertTriangle} label="High risk" value={stats.highRisk} tone="danger" />
      </div>

      <div className="mt-6 grid gap-4 rounded-2xl border border-forest-100 bg-white p-4 shadow-sm lg:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
          />

          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, beneficiary ID, phone, need, city..."
            className="w-full rounded-xl border border-forest-100 bg-paper-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full rounded-xl border border-forest-100 bg-paper-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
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
            description="Register a beneficiary or change your search/filter."
            action={
              <button onClick={() => setIsModalOpen(true)} className="btn-primary">
                Register beneficiary
              </button>
            }
          />
        ) : (
          <div className="grid gap-4">
            {filteredBeneficiaries.map((beneficiary) => (
              <BeneficiaryCard
                key={beneficiary._id}
                beneficiary={beneficiary}
                onView={() => setSelected(beneficiary)}
              />
            ))}
          </div>
        )}
      </div>

      <RegisterModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => {
          setIsModalOpen(false);
          load();
        }}
      />

      <BeneficiaryDetailModal
        beneficiary={selected}
        onClose={() => setSelected(null)}
        onUpdated={() => {
          setSelected(null);
          load();
        }}
      />
    </div>
  );
}

function BeneficiaryCard({ beneficiary, onView }) {
  return (
    <div className="rounded-3xl border border-forest-100 bg-white p-5 shadow-sm transition hover:shadow-lg">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <Users size={25} />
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

            <div className="mt-4 grid gap-2 text-sm text-forest-600 sm:grid-cols-2">
              <Info icon={Phone} text={beneficiary.phone || 'No phone'} />
              <Info
                icon={MapPin}
                text={`${beneficiary.address?.city || 'Unknown'}, ${
                  beneficiary.address?.state || 'Unknown'
                }`}
              />
              <Info icon={HeartPulse} text={`Risk score: ${beneficiary.riskScore ?? 0}`} />
              <Info icon={FileText} text={beneficiary.proofDocumentUrl ? 'Proof uploaded' : 'No proof uploaded'} />
            </div>
          </div>
        </div>

        <button
          onClick={onView}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-forest-100 bg-white px-4 py-3 text-sm font-semibold text-forest-700 hover:bg-forest-50"
        >
          <FileText size={16} />
          Details
        </button>
      </div>
    </div>
  );
}

function RegisterModal({ isOpen, onClose, onCreated }) {
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      incomeCategory: 'BPL',
      needCategory: 'Food',
      urgencyLevel: 'High',
      familySize: 1,
      state: 'Tamil Nadu',
      city: 'Tiruvannamalai',
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = async (data) => {
    setIsSubmitting(true);

    try {
      const payload = {
        name: data.name,
        age: data.age ? Number(data.age) : undefined,
        phone: data.phone,
        address: {
          city: data.city,
          state: data.state,
          fullAddress: data.fullAddress,
        },
        familySize: data.familySize ? Number(data.familySize) : 1,
        incomeCategory: data.incomeCategory,
        needCategory: data.needCategory,
        urgencyLevel: data.urgencyLevel,
      };

      if (data.volunteerName) {
        payload.assignedVolunteer = {
          name: data.volunteerName,
          phone: data.volunteerPhone,
          notes: data.volunteerNotes,
        };
      }

      const { payload: result } = await registerBeneficiary(payload);

      if (result?.riskFlags?.length) {
        showToast(`Registered. Risk flags: ${result.riskFlags.join('; ')}`, 'info');
      } else {
        showToast('Beneficiary registered successfully', 'success');
      }

      reset();
      onCreated();
    } catch (err) {
      showToast(err.message || 'Unable to register beneficiary', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Register beneficiary">
      <form id="beneficiary-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <input className="input-field w-full" {...register('name', { required: true })} />
          </Field>

          <Field label="Age">
            <input type="number" min="1" className="input-field w-full" {...register('age')} />
          </Field>
        </div>

        <Field label="Phone">
          <input className="input-field w-full" {...register('phone', { required: true })} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City">
            <input className="input-field w-full" {...register('city', { required: true })} />
          </Field>

          <Field label="State">
            <input className="input-field w-full" {...register('state', { required: true })} />
          </Field>
        </div>

        <Field label="Full address">
          <input className="input-field w-full" {...register('fullAddress')} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Family size">
            <input type="number" min="1" className="input-field w-full" {...register('familySize')} />
          </Field>

          <Field label="Income category">
            <select className="input-field w-full" {...register('incomeCategory', { required: true })}>
              {INCOME_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Need category">
            <select className="input-field w-full" {...register('needCategory', { required: true })}>
              {NEED_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Urgency">
            <select className="input-field w-full" {...register('urgencyLevel')}>
              {URGENCY.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="rounded-2xl border border-forest-100 p-4">
          <p className="mb-3 text-sm font-semibold text-forest-800">
            Assigned volunteer (optional)
          </p>

          <div className="grid gap-3">
            <input className="input-field w-full" placeholder="Volunteer name" {...register('volunteerName')} />
            <input className="input-field w-full" placeholder="Volunteer phone" {...register('volunteerPhone')} />
            <input className="input-field w-full" placeholder="Notes" {...register('volunteerNotes')} />
          </div>
        </div>
      </form>

      <div className="mt-6 flex justify-end gap-3 border-t border-forest-100 pt-5">
        <button type="button" onClick={handleClose} className="btn-secondary">
          Cancel
        </button>

        <button
          type="submit"
          form="beneficiary-form"
          disabled={isSubmitting}
          className="btn-primary"
        >
          {isSubmitting ? 'Registering...' : 'Register beneficiary'}
        </button>
      </div>
    </Modal>
  );
}

function BeneficiaryDetailModal({ beneficiary, onClose, onUpdated }) {
  const { showToast } = useToast();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [notes, setNotes] = useState('');

  const fileInputRef = useRef(null);

  if (!beneficiary) return null;

  const handleDecision = async (decision, verificationStage) => {
    setIsSubmitting(true);

    try {
      await verifyBeneficiary(beneficiary._id, {
        decision,
        notes,
        verificationStage,
      });

      showToast(`Beneficiary marked as ${decision}`, 'success');
      onUpdated();
    } catch (err) {
      showToast(err.message || 'Unable to verify beneficiary', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    try {
      await uploadBeneficiaryDocument(beneficiary._id, file);
      showToast('Document uploaded successfully', 'success');
      onUpdated();
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setIsUploading(false);
      event.target.value = '';
    }
  };

  return (
    <Modal isOpen={Boolean(beneficiary)} onClose={onClose} title={beneficiary.name}>
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          <Badge value={beneficiary.riskLevel || 'Risk'} />
          <Badge value={beneficiary.verificationStatus || 'Pending'} />
          <Badge value={beneficiary.verificationStage || 'Stage pending'} />
        </div>

        <section>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Beneficiary details
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <Detail label="Beneficiary ID" value={beneficiary.beneficiaryId} />
            <Detail label="Phone" value={beneficiary.phone} />
            <Detail label="Need" value={beneficiary.needCategory} />
            <Detail label="Urgency" value={beneficiary.urgencyLevel} />
            <Detail label="Income" value={beneficiary.incomeCategory} />
            <Detail label="Family size" value={beneficiary.familySize} />
            <Detail label="Risk score" value={beneficiary.riskScore} />
            <Detail label="Previous assistance" value={beneficiary.previousAssistanceCount} />
          </div>
        </section>

        <section>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Location
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <Detail label="City" value={beneficiary.address?.city} />
            <Detail label="State" value={beneficiary.address?.state} />
            <Detail label="Address" value={beneficiary.address?.fullAddress} />
          </div>
        </section>

        <section>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-forest-400">
            Proof document
          </p>

          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="btn-secondary"
            >
              {isUploading ? <Spinner size={14} /> : <Upload size={14} />}
              {beneficiary.proofDocumentUrl ? 'Replace document' : 'Upload document'}
            </button>

            {beneficiary.proofDocumentUrl && (
              <a
                href={beneficiary.proofDocumentUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                <FileText size={14} />
                View proof
              </a>
            )}
          </div>
        </section>

        {beneficiary.verificationStatus === 'Pending' && (
          <section>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-forest-400">
              Verification notes
            </p>

            <textarea
              className="input-field w-full"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add verification notes..."
            />
          </section>
        )}

        {beneficiary.timeline?.length > 0 && (
          <section>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-forest-400">
              Timeline
            </p>

            <div className="space-y-3">
              {beneficiary.timeline.map((item, index) => (
                <div
                  key={`${item.status}-${index}`}
                  className="rounded-2xl border border-forest-100 bg-paper-50 p-4"
                >
                  <p className="font-semibold text-forest-900">
                    {item.status}
                  </p>
                  <p className="mt-1 text-sm text-forest-600">
                    {item.note || 'No note'}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {beneficiary.verificationStatus === 'Pending' && (
        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-forest-100 pt-5">
          <button
            onClick={() => handleDecision('Rejected')}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
          >
            <XCircle size={16} />
            Reject
          </button>

          <button
            onClick={() => handleDecision('Verified', 'Document Verified')}
            disabled={isSubmitting}
            className="btn-secondary"
          >
            <FileText size={16} />
            Documents verified
          </button>

          <button
            onClick={() => handleDecision('Verified', 'Field Visit Completed')}
            disabled={isSubmitting}
            className="btn-secondary"
          >
            <ShieldCheck size={16} />
            Field visit done
          </button>

          <button
            onClick={() => handleDecision('Verified', 'Approved')}
            disabled={isSubmitting}
            className="btn-primary"
          >
            <CheckCircle2 size={16} />
            Approve
          </button>
        </div>
      )}
    </Modal>
  );
}

function StatCard({ icon: Icon, label, value, tone = 'neutral' }) {
  const toneClasses = {
    neutral: 'text-forest-600 bg-forest-50',
    positive: 'text-emerald-700 bg-emerald-50',
    warning: 'text-amber-700 bg-amber-50',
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

function Field({ label, children }) {
  return (
    <div>
      <label className="label-text mb-2 block">{label}</label>
      {children}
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
  return (
    <div>
      <p className="label-text">{label}</p>
      <p className="mt-1 rounded-xl bg-forest-50 px-3 py-2 text-sm text-forest-800">
        {value || 'Not available'}
      </p>
    </div>
  );
}