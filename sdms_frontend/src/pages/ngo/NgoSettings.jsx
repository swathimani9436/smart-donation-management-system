import { useState } from 'react';
import {
  Building2,
  Settings,
  Mail,
  Bell,
  MapPin,
  Phone,
  ShieldCheck,
  Save,
  HeartHandshake,
  Users,
  PackageCheck,
  BadgeCheck,
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

import { uploadNGODocument } from '../../api/uploads';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const DOCUMENTS = [
  {
    key: 'registrationCertificate',
    title: 'Registration Certificate',
    description: 'Trust / Society / Section 8 registration proof.',
    required: true,
    field: 'registrationCertificateUrl',
  },
  {
    key: 'proofDocument',
    title: 'Government / NGO Proof',
    description: 'Official organization proof or authorization document.',
    required: true,
    field: 'proofDocumentUrl',
  },
  {
    key: 'bankProof',
    title: 'Bank Proof',
    description: 'Cancelled cheque or passbook proof for account verification.',
    required: false,
    field: 'bankProofUrl',
  },
  {
    key: 'taxExemptionCertificate',
    title: '80G / 12A Certificate',
    description: 'Optional tax exemption certificate if available.',
    required: false,
    field: 'taxExemptionCertificateUrl',
  },
];

export default function NgoSettings() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [matchAlerts, setMatchAlerts] = useState(true);
  const [beneficiaryAlerts, setBeneficiaryAlerts] = useState(true);
  const [uploading, setUploading] = useState(null);
  const [uploadedDocs, setUploadedDocs] = useState(user?.ngoDetails || {});

  const handleSave = () => {
    showToast('NGO settings saved successfully', 'success');
  };

  const handleDocumentUpload = async (documentType, file) => {
    if (!file) return;

    const allowedTypes = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/jpg',
    ];

    if (!allowedTypes.includes(file.type)) {
      showToast('Only PDF, JPG, JPEG, and PNG files are allowed', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('File size should be less than 5 MB', 'error');
      return;
    }

    setUploading(documentType);

    try {
      const res = await uploadNGODocument(file, documentType);
      const ngo = res?.payload?.ngo || res?.ngo;

      setUploadedDocs(ngo?.ngoDetails || {});
      showToast('Document uploaded successfully', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to upload document', 'error');
    } finally {
      setUploading(null);
    }
  };

  const registrationId =
    user?.registrationId ||
    user?.ngoDetails?.registrationNumber ||
    'Generated after registration';

  const currentDocs = {
    ...user?.ngoDetails,
    ...uploadedDocs,
  };

  const mandatoryUploaded =
    Boolean(currentDocs.registrationCertificateUrl) ||
    Boolean(currentDocs.proofDocumentUrl);

  return (
    <div className="max-w-6xl">
      <section className="rounded-3xl bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-8 text-white shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-100">
              NGO Configuration
            </p>

            <h1 className="text-3xl font-bold">NGO Settings</h1>

            <p className="mt-3 max-w-2xl text-emerald-100">
              Manage organization details, verification documents, notification
              preferences, and operational controls.
            </p>
          </div>

          <button
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            <Save size={17} />
            Save settings
          </button>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={ShieldCheck}
          label="Verification"
          value={user?.verificationStatus || 'pending'}
          tone={user?.verificationStatus === 'approved' ? 'positive' : 'warning'}
        />
        <StatCard
          icon={FileText}
          label="Mandatory documents"
          value={mandatoryUploaded ? 'Uploaded' : 'Pending'}
          tone={mandatoryUploaded ? 'positive' : 'warning'}
        />
        <StatCard icon={Users} label="Beneficiary tools" value="Active" />
        <StatCard
          icon={PackageCheck}
          label="Allocation engine"
          value="Enabled"
          tone="positive"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <SectionHeader
            icon={Building2}
            title="Organization Profile"
            description="Basic NGO registration and identity details."
            tone="emerald"
          />

          <div className="mt-5 grid gap-4">
            <InfoField label="Registration ID" value={registrationId} highlight />
            <InfoField label="Organization name" value={user?.name || 'NGO'} />
            <InfoField label="Email" value={user?.email || 'Not available'} />
            <InfoField label="Role" value={user?.role || 'ngo'} />
            <InfoField
              label="Organization type"
              value={user?.ngoDetails?.organizationType || 'Not available'}
            />
          </div>
        </div>

        <div className="card p-6">
          <SectionHeader
            icon={MapPin}
            title="Contact & Location"
            description="Public contact details used for coordination."
            tone="blue"
          />

          <div className="mt-5 grid gap-4">
            <InfoField label="Phone" value={user?.phone || 'Not available'} />
            <InfoField label="City" value={user?.location?.city || 'Not available'} />
            <InfoField label="State" value={user?.location?.state || 'Not available'} />
            <InfoField
              label="Description"
              value={
                user?.ngoDetails?.description ||
                'No organization description provided yet.'
              }
            />
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
        <SectionHeader
          icon={ShieldCheck}
          title="NGO KYC & Document Verification"
          description="Upload official documents required for admin approval and fraud prevention."
          tone="emerald"
        />

        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 text-amber-700" size={20} />
            <div>
              <p className="text-sm font-bold text-amber-900">
                Verification requirement
              </p>
              <p className="mt-1 text-sm text-amber-700">
                Admin approval is allowed only after Registration Certificate or
                Government / NGO proof is uploaded.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {DOCUMENTS.map((doc) => (
            <DocumentUploadCard
              key={doc.key}
              doc={doc}
              uploadedUrl={currentDocs?.[doc.field]}
              uploading={uploading === doc.key}
              onUpload={(file) => handleDocumentUpload(doc.key, file)}
            />
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <SectionHeader
            icon={Bell}
            title="Notification Preferences"
            description="Control alerts related to needs, matches, and beneficiaries."
            tone="amber"
          />

          <div className="mt-5 space-y-4">
            <ToggleRow
              icon={Mail}
              title="Email alerts"
              description="Receive important SDMS updates through email."
              enabled={emailAlerts}
              onChange={() => setEmailAlerts((prev) => !prev)}
            />

            <ToggleRow
              icon={HeartHandshake}
              title="Match alerts"
              description="Notify when a donor submission matches your need."
              enabled={matchAlerts}
              onChange={() => setMatchAlerts((prev) => !prev)}
            />

            <ToggleRow
              icon={Users}
              title="Beneficiary alerts"
              description="Notify when beneficiary verification changes."
              enabled={beneficiaryAlerts}
              onChange={() => setBeneficiaryAlerts((prev) => !prev)}
            />
          </div>
        </div>

        <div className="card p-6">
          <SectionHeader
            icon={Settings}
            title="Operational Status"
            description="Current NGO-side SDMS feature availability."
            tone="purple"
          />

          <div className="mt-5 space-y-3">
            <StatusItem
              label="Post needs"
              value={user?.verificationStatus === 'approved' ? 'Enabled' : 'After verification'}
            />
            <StatusItem
              label="Receive matches"
              value={user?.verificationStatus === 'approved' ? 'Enabled' : 'After verification'}
            />
            <StatusItem label="Register beneficiaries" value="Enabled" />
            <StatusItem label="Confirm delivery" value="Enabled" />
          </div>
        </div>
      </div>
    </div>
  );
}
function DocumentUploadCard({ doc, uploadedUrl, uploading, onUpload }) {
  const [previewOpen, setPreviewOpen] = useState(false);

  const previewUrl = uploadedUrl
    ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(uploadedUrl)}`
    : '';

  return (
    <div className="rounded-2xl border border-forest-100 bg-slate-50 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-forest-950">{doc.title}</h3>
            {doc.required && (
              <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                Required
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-forest-500">{doc.description}</p>
        </div>

        {uploadedUrl ? (
          <CheckCircle2 className="text-emerald-600" size={22} />
        ) : (
          <FileText className="text-forest-400" size={22} />
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
          <Upload size={16} />
          {uploading ? 'Uploading...' : uploadedUrl ? 'Replace file' : 'Upload file'}
          <input
            type="file"
            className="hidden"
            accept=".pdf,.png,.jpg,.jpeg"
            disabled={uploading}
            onChange={(e) => onUpload(e.target.files?.[0])}
          />
        </label>

        {uploadedUrl && (
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            View uploaded file
          </button>
        )}
      </div>

      <p className="mt-3 text-xs text-forest-400">
        Accepted formats: PDF, JPG, JPEG, PNG. Max size: 5 MB.
      </p>

      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="h-[85vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-5 py-3">
              <h3 className="font-semibold text-forest-950">{doc.title}</h3>
              <button
                onClick={() => setPreviewOpen(false)}
                className="rounded-lg bg-red-50 px-3 py-1 text-sm font-semibold text-red-600 hover:bg-red-100"
              >
                Close
              </button>
            </div>

            <iframe
              src={previewUrl}
              title={doc.title}
              className="h-full w-full"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function SectionHeader({ icon: Icon, title, description, tone }) {
  const toneClasses = {
    emerald: 'bg-emerald-50 text-emerald-700',
    blue: 'bg-blue-50 text-blue-700',
    amber: 'bg-amber-50 text-amber-700',
    purple: 'bg-purple-50 text-purple-700',
  }[tone];

  return (
    <div className="flex items-center gap-3">
      <div className={`rounded-xl p-2 ${toneClasses}`}>
        <Icon size={20} />
      </div>

      <div>
        <h2 className="font-display text-lg font-semibold text-forest-950">
          {title}
        </h2>
        <p className="text-sm text-forest-500">{description}</p>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone = 'neutral' }) {
  const toneClasses = {
    neutral: 'text-forest-600 bg-forest-50',
    positive: 'text-emerald-700 bg-emerald-50',
    warning: 'text-amber-700 bg-amber-50',
  }[tone];

  return (
    <div className="card p-5">
      <div className={`mb-3 inline-flex rounded-xl p-2 ${toneClasses}`}>
        <Icon size={18} />
      </div>
      <p className="font-display text-xl font-semibold capitalize text-forest-950">
        {value}
      </p>
      <p className="text-sm text-forest-500">{label}</p>
    </div>
  );
}

function InfoField({ label, value, highlight = false }) {
  return (
    <div>
      <p className="label-text">{label}</p>
      <div
        className={`mt-1 flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${
          highlight
            ? 'border border-emerald-200 bg-emerald-50 font-semibold text-emerald-800'
            : 'bg-forest-50 text-forest-800'
        }`}
      >
        {highlight && <BadgeCheck size={16} />}
        <span>{value || 'Not available'}</span>
      </div>
    </div>
  );
}

function ToggleRow({ icon: Icon, title, description, enabled, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-forest-100 p-4">
      <div className="flex gap-3">
        <div className="mt-1 text-forest-500">
          <Icon size={18} />
        </div>
        <div>
          <p className="font-semibold text-forest-950">{title}</p>
          <p className="text-sm text-forest-500">{description}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onChange}
        className={`h-7 w-12 rounded-full p-1 transition ${
          enabled ? 'bg-emerald-600' : 'bg-forest-200'
        }`}
      >
        <span
          className={`block h-5 w-5 rounded-full bg-white transition ${
            enabled ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

function StatusItem({ label, value }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-forest-50 px-4 py-3">
      <span className="text-sm text-forest-600">{label}</span>
      <span className="text-sm font-semibold text-forest-950">{value}</span>
    </div>
  );
}