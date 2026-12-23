import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Plus,
  Search,
  Filter,
  ClipboardList,
  Package,
  Calendar,
  MapPin,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

import { getMyNeeds, createNeed } from '../../api/needs';
import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

const CATEGORIES = [
  'Food',
  'Clothes',
  'Books',
  'Medicine',
  'Furniture',
  'Electronics',
  'Money',
  'Other',
];

const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

const STATUS_OPTIONS = [
  'All',
  'Open',
  'Partially Fulfilled',
  'Fulfilled',
  'Cancelled',
];

export default function NgoNeeds() {
  const { showToast } = useToast();

  const [needs, setNeeds] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const load = () => {
    getMyNeeds()
      .then((res) => {
        setNeeds(res?.payload?.needs || res?.needs || []);
      })
      .catch((err) => showToast(err.message || 'Unable to load needs', 'error'));
  };

  useEffect(() => {
    load();
  }, []);

  const filteredNeeds = useMemo(() => {
    if (!needs) return [];

    const term = searchTerm.toLowerCase().trim();

    return needs.filter((need) => {
      const matchesSearch =
        !term ||
        need.title?.toLowerCase().includes(term) ||
        need.category?.toLowerCase().includes(term) ||
        need.priority?.toLowerCase().includes(term) ||
        need.location?.city?.toLowerCase().includes(term) ||
        need.location?.state?.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === 'All' || need.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [needs, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const list = needs || [];

    return {
      total: list.length,
      open: list.filter((n) => n.status === 'Open').length,
      partial: list.filter((n) => n.status === 'Partially Fulfilled').length,
      fulfilled: list.filter((n) => n.status === 'Fulfilled').length,
      urgent: list.filter((n) => ['Critical', 'High'].includes(n.priority)).length,
    };
  }, [needs]);

  if (needs === null) return <PageLoader />;

  return (
    <div className="max-w-6xl">
      <section className="rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 p-8 text-white shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
              Need Management
            </p>

            <h1 className="text-3xl font-bold">Our Needs</h1>

            <p className="mt-3 max-w-2xl text-blue-100">
              Post public needs, monitor fulfillment progress, and help the
              matching engine connect suitable donations to your organization.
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
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50"
            >
              <Plus size={17} />
              Post need
            </button>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={ClipboardList} label="Total needs" value={stats.total} />
        <StatCard icon={Clock} label="Open" value={stats.open} tone="info" />
        <StatCard icon={Package} label="Partially fulfilled" value={stats.partial} tone="warning" />
        <StatCard icon={CheckCircle2} label="Fulfilled" value={stats.fulfilled} tone="positive" />
        <StatCard icon={AlertTriangle} label="Urgent needs" value={stats.urgent} tone="danger" />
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
            placeholder="Search by title, category, priority, city..."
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

      <div className="mt-6">
        {filteredNeeds.length === 0 ? (
          <EmptyState
            title="No needs found"
            description="Post a new need or change your search/filter."
            action={
              <button onClick={() => setIsModalOpen(true)} className="btn-primary">
                Post need
              </button>
            }
          />
        ) : (
          <div className="grid gap-4">
            {filteredNeeds.map((need) => (
              <NeedCard key={need._id} need={need} />
            ))}
          </div>
        )}
      </div>

      <NewNeedModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => {
          setIsModalOpen(false);
          load();
        }}
      />
    </div>
  );
}

function NeedCard({ need }) {
  const required = Number(need.quantityRequired?.value || 0);
  const fulfilled = Number(need.quantityFulfilled?.value || 0);
  const percent = required ? Math.min(Math.round((fulfilled / required) * 100), 100) : 0;

  return (
    <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-sm transition hover:shadow-lg">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <ClipboardList size={25} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-forest-950">
                {need.title}
              </h2>

              <Badge value={need.priority} />
              <Badge value={need.status} />
            </div>

            <p className="mt-1 max-w-3xl text-sm text-forest-500">
              {need.description || 'No description provided.'}
            </p>

            <div className="mt-4 grid gap-2 text-sm text-forest-600 sm:grid-cols-2">
              <Info
                icon={Package}
                text={`${fulfilled}/${required} ${
                  need.quantityRequired?.unit || 'units'
                } fulfilled`}
              />

              <Info
                icon={Calendar}
                text={`Deadline: ${formatDate(need.deadline)}`}
              />

              <Info
                icon={MapPin}
                text={`${need.location?.city || 'Unknown'}, ${
                  need.location?.state || 'Unknown'
                }`}
              />

              <Info icon={ClipboardList} text={need.category || 'Category'} />
            </div>
          </div>
        </div>

        <div className="min-w-[180px] rounded-2xl bg-forest-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-forest-400">
            Fulfillment
          </p>

          <p className="mt-1 font-display text-2xl font-semibold text-forest-950">
            {percent}%
          </p>

          <div className="mt-3 h-3 rounded-full bg-white">
            <div
              className="h-3 rounded-full bg-blue-600"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function NewNeedModal({ isOpen, onClose, onCreated }) {
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      category: 'Food',
      priority: 'High',
      unit: 'kg',
      city: 'Tiruvannamalai',
      state: 'Tamil Nadu',
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = async (data) => {
    setIsSubmitting(true);

    try {
      await createNeed({
        category: data.category,
        title: data.title,
        description: data.description,
        quantityRequired: {
          value: Number(data.quantityValue),
          unit: data.unit || 'units',
        },
        priority: data.priority,
        deadline: data.deadline,
        location: {
          city: data.city,
          state: data.state,
        },
      });

      showToast('Need posted successfully', 'success');
      reset();
      onCreated();
    } catch (err) {
      showToast(err.message || 'Unable to post need', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Post a new need">
      <form id="need-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Field label="Category">
          <select
            className="input-field w-full"
            {...register('category', { required: true })}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Need title">
          <input
            className="input-field w-full"
            placeholder="e.g. Rice for 50 families"
            {...register('title', { required: true })}
          />
        </Field>

        <Field label="Description">
          <textarea
            className="input-field w-full"
            rows={3}
            placeholder="Explain who this need supports and why it is required."
            {...register('description', { required: true })}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Quantity needed">
            <input
              type="number"
              min="1"
              className="input-field w-full"
              {...register('quantityValue', { required: true })}
            />
          </Field>

          <Field label="Unit">
            <input
              className="input-field w-full"
              placeholder="kg / packets / pieces"
              {...register('unit')}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Priority">
            <select
              className="input-field w-full"
              {...register('priority', { required: true })}
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Deadline">
            <input
              type="date"
              className="input-field w-full"
              {...register('deadline', { required: true })}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City">
            <input
              className="input-field w-full"
              {...register('city', { required: true })}
            />
          </Field>

          <Field label="State">
            <input
              className="input-field w-full"
              {...register('state', { required: true })}
            />
          </Field>
        </div>
      </form>

      <div className="mt-6 flex justify-end gap-3 border-t border-forest-100 pt-5">
        <button type="button" onClick={handleClose} className="btn-secondary">
          Cancel
        </button>

        <button
          type="submit"
          form="need-form"
          disabled={isSubmitting}
          className="btn-primary"
        >
          {isSubmitting ? 'Posting...' : 'Post need'}
        </button>
      </div>
    </Modal>
  );
}

function StatCard({ icon: Icon, label, value, tone = 'neutral' }) {
  const toneClasses = {
    neutral: 'text-forest-600 bg-forest-50',
    positive: 'text-emerald-700 bg-emerald-50',
    warning: 'text-amber-700 bg-amber-50',
    danger: 'text-red-700 bg-red-50',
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
      <span>{text}</span>
    </div>
  );
}

function formatDate(date) {
  if (!date) return 'No deadline';

  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}