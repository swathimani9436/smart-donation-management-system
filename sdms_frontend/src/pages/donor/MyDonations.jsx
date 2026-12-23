import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Plus,
  Search,
  Package,
  MapPin,
  Calendar,
  Upload,
  Eye,
  Filter,
} from 'lucide-react';

import { getMyDonations, createDonation } from '../../api/donations';
import { uploadDonationImage } from '../../api/uploads';
import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ReceiptDownloadButton from '../../components/donations/ReceiptDownloadButton';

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

const STATUSES = [
  'All',
  'Submitted',
  'Matched',
  'In Transit',
  'Delivered',
  'Acknowledged',
];

export default function MyDonations() {
  const { showToast } = useToast();

  const [donations, setDonations] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const load = () => {
    getMyDonations()
      .then(({ payload }) => setDonations(payload.donations || []))
      .catch((err) => showToast(err.message, 'error'));
  };

  useEffect(() => {
    load();
  }, []);

  const filteredDonations = useMemo(() => {
    if (!donations) return [];

    return donations.filter((donation) => {
      const term = searchTerm.toLowerCase().trim();

      const matchesSearch =
        !term ||
        donation.title?.toLowerCase().includes(term) ||
        donation.category?.toLowerCase().includes(term) ||
        donation.trackingId?.toLowerCase().includes(term) ||
        donation.status?.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === 'All' || donation.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [donations, searchTerm, statusFilter]);

  if (donations === null) return <PageLoader />;

  return (
    <div className="max-w-6xl">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-2 inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Donor Workspace
          </p>

          <h1 className="font-display text-2xl font-semibold text-forest-950">
            My Donations
          </h1>

          <p className="mt-1 text-sm text-forest-500">
            Submit donations, upload proof images, download receipts, and track their journey.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 hover:bg-blue-700"
        >
          <Plus size={17} />
          New donation
        </button>
      </div>

      <div className="mt-6 rounded-2xl border border-forest-100 bg-white p-4 shadow-sm">
        <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
            />

            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by title, category, status, or tracking ID..."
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
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status === 'All' ? 'All statuses' : status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mt-6">
        {filteredDonations.length === 0 ? (
          <EmptyState
            title={
              searchTerm || statusFilter !== 'All'
                ? 'No matching donations'
                : 'No donations yet'
            }
            description={
              searchTerm || statusFilter !== 'All'
                ? 'Try changing your search or filter.'
                : 'Submit your first donation to start tracking its journey.'
            }
            action={
              <button onClick={() => setIsModalOpen(true)} className="btn-primary">
                Submit a donation
              </button>
            }
          />
        ) : (
          <div className="grid gap-4">
            {filteredDonations.map((donation) => (
              <DonationCard
                key={donation._id}
                donation={donation}
                onView={() => setSelectedDonation(donation)}
                onUploaded={load}
              />
            ))}
          </div>
        )}
      </div>

      <NewDonationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => {
          setIsModalOpen(false);
          load();
        }}
      />

      <DonationDetailsModal
        donation={selectedDonation}
        onClose={() => setSelectedDonation(null)}
      />
    </div>
  );
}

function DonationCard({ donation, onView, onUploaded }) {
  const { showToast } = useToast();
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);

    try {
      await uploadDonationImage(donation._id, file);
      showToast('Donation image uploaded successfully', 'success');
      onUploaded();
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  return (
    <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-sm transition hover:shadow-lg">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Package size={25} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-forest-950">
                {donation.title}
              </h2>
              <Badge value={donation.status} />
            </div>

            <p className="mt-1 text-sm text-forest-500">
              {donation.description || 'No description provided'}
            </p>

            <div className="mt-4 grid gap-2 text-sm text-forest-600 sm:grid-cols-2">
              <Info
                icon={Package}
                text={`${donation.quantity?.value || 0} ${
                  donation.quantity?.unit || 'units'
                }`}
              />
              <Info
                icon={MapPin}
                text={`${donation.location?.city || 'Unknown'}, ${
                  donation.location?.state || 'Unknown'
                }`}
              />
              <Info
                icon={Calendar}
                text={
                  donation.createdAt
                    ? new Date(donation.createdAt).toLocaleDateString()
                    : 'No date'
                }
              />
              <Info icon={Eye} text={donation.trackingId || 'No tracking ID'} />
            </div>

            {donation.images?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {donation.images.map((url, index) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-forest-50 px-3 py-2 text-xs font-semibold text-forest-700 hover:bg-forest-100"
                  >
                    View file {index + 1}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-forest-100 bg-white px-4 py-3 text-sm font-semibold text-forest-700 hover:bg-forest-50">
            <Upload size={16} />
            {uploading ? 'Uploading...' : 'Upload file'}
            <input
              type="file"
              className="hidden"
              accept="image/*,.pdf"
              onChange={handleFileUpload}
              disabled={uploading}
            />
          </label>

          <ReceiptDownloadButton donation={donation} />

          <button
            onClick={onView}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Eye size={16} />
            Details
          </button>
        </div>
      </div>
    </div>
  );
}

function NewDonationModal({ isOpen, onClose, onCreated }) {
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      category: 'Food',
      condition: 'New',
      pickupPreference: 'Either',
      unit: 'kg',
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
      await createDonation({
        category: data.category,
        title: data.title,
        description: data.description,
        quantity: {
          value: Number(data.quantityValue),
          unit: data.unit || 'units',
        },
        condition: data.condition,
        location: {
          city: data.city,
          state: data.state,
        },
        pickupPreference: data.pickupPreference,
      });

      showToast('Donation submitted successfully', 'success');
      reset();
      onCreated();
    } catch (err) {
      showToast(err.message || 'Donation submission failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Submit a new donation">
      <form id="donation-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="label-text mb-2 block">Category</label>
          <select
            className="input-field w-full"
            {...register('category', { required: 'Category is required' })}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {errors.category && <ErrorText message={errors.category.message} />}
        </div>

        <div>
          <label className="label-text mb-2 block">Title</label>
          <input
            className="input-field w-full"
            placeholder="e.g. 20 sets of clothes"
            {...register('title', { required: 'Title is required' })}
          />
          {errors.title && <ErrorText message={errors.title.message} />}
        </div>

        <div>
          <label className="label-text mb-2 block">Description</label>
          <textarea
            className="input-field w-full"
            rows={3}
            placeholder="Describe donation condition, use case, and pickup details"
            {...register('description', { required: 'Description is required' })}
          />
          {errors.description && <ErrorText message={errors.description.message} />}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text mb-2 block">Quantity</label>
            <input
              type="number"
              min="1"
              className="input-field w-full"
              placeholder="5"
              {...register('quantityValue', {
                required: 'Quantity is required',
                min: { value: 1, message: 'Quantity must be at least 1' },
              })}
            />
            {errors.quantityValue && <ErrorText message={errors.quantityValue.message} />}
          </div>

          <div>
            <label className="label-text mb-2 block">Unit</label>
            <input
              className="input-field w-full"
              placeholder="kg / sets / pieces"
              {...register('unit')}
            />
          </div>
        </div>

        <div>
          <label className="label-text mb-2 block">Condition</label>
          <select
            className="input-field w-full"
            {...register('condition', { required: 'Condition is required' })}
          >
            <option value="New">New</option>
            <option value="Good">Good</option>
            <option value="Used">Used</option>
          </select>
          {errors.condition && <ErrorText message={errors.condition.message} />}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text mb-2 block">City</label>
            <input
              className="input-field w-full"
              placeholder="Tiruvannamalai"
              {...register('city', { required: 'City is required' })}
            />
            {errors.city && <ErrorText message={errors.city.message} />}
          </div>

          <div>
            <label className="label-text mb-2 block">State</label>
            <input
              className="input-field w-full"
              placeholder="Tamil Nadu"
              {...register('state', { required: 'State is required' })}
            />
            {errors.state && <ErrorText message={errors.state.message} />}
          </div>
        </div>

        <div>
          <label className="label-text mb-2 block">Pickup preference</label>
          <select className="input-field w-full" {...register('pickupPreference')}>
            <option value="Either">Either</option>
            <option value="Pickup">Pickup</option>
            <option value="Drop-off">Drop-off</option>
          </select>
        </div>
      </form>

      <div className="mt-6 flex justify-end gap-3 border-t border-forest-100 pt-5">
        <button type="button" onClick={handleClose} className="btn-secondary">
          Cancel
        </button>

        <button
          type="submit"
          form="donation-form"
          disabled={isSubmitting}
          className="btn-primary"
        >
          {isSubmitting ? 'Submitting...' : 'Submit donation'}
        </button>
      </div>
    </Modal>
  );
}

function DonationDetailsModal({ donation, onClose }) {
  if (!donation) return null;

  return (
    <Modal isOpen={Boolean(donation)} onClose={onClose} title="Donation details">
      <div className="space-y-4">
        <Detail label="Title" value={donation.title} />
        <Detail label="Description" value={donation.description} />
        <Detail label="Category" value={donation.category} />
        <Detail label="Status" value={donation.status} />
        <Detail label="Tracking ID" value={donation.trackingId} />
        <Detail
          label="Quantity"
          value={`${donation.quantity?.value || 0} ${
            donation.quantity?.unit || 'units'
          }`}
        />
        <Detail
          label="Location"
          value={`${donation.location?.city || 'Unknown'}, ${
            donation.location?.state || 'Unknown'
          }`}
        />
        <Detail label="Pickup preference" value={donation.pickupPreference} />
        <Detail
          label="Created on"
          value={
            donation.createdAt
              ? new Date(donation.createdAt).toLocaleString()
              : 'Not available'
          }
        />

        {donation.images?.length > 0 && (
          <div>
            <p className="label-text">Uploaded files</p>
            <div className="mt-2 flex flex-wrap gap-2">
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

        <div className="border-t border-forest-100 pt-4">
          <ReceiptDownloadButton donation={donation} />
        </div>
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

function ErrorText({ message }) {
  return <p className="mt-1 text-xs text-red-600">{message}</p>;
}