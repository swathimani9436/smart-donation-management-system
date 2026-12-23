import { useState } from 'react';
import {
  User,
  MapPin,
  Phone,
  Mail,
  Bell,
  Save,
  Gift,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Heart,
  Settings,
  BadgeCheck,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function DonorSettings() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [matchAlerts, setMatchAlerts] = useState(true);
  const [deliveryAlerts, setDeliveryAlerts] = useState(true);

  const handleSave = () => {
    showToast('Donor settings saved successfully', 'success');
  };

  return (
    <div className="max-w-6xl">
      <section className="rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 p-8 text-white shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
              Donor Configuration
            </p>

            <h1 className="text-3xl font-bold">Donor Settings</h1>

            <p className="mt-3 max-w-2xl text-blue-100">
              Manage your donor profile, contact information, donation
              preferences, and tracking notifications.
            </p>
          </div>

          <button
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50"
          >
            <Save size={17} />
            Save settings
          </button>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ShieldCheck} label="Account status" value="Active" tone="positive" />
        <StatCard icon={Gift} label="Donation access" value="Enabled" />
        <StatCard icon={QrCode} label="QR tracking" value="Enabled" />
        <StatCard icon={CheckCircle2} label="Lifecycle tracking" value="Active" tone="positive" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <SectionHeader
            icon={User}
            title="Donor Profile"
            description="Basic donor identity and account details."
            tone="blue"
          />

          <div className="mt-5 grid gap-4">
            <InfoField
              label="Registration ID"
              value={user?.registrationId || 'Generated after registration'}
              highlight
            />
            <InfoField label="Full name" value={user?.name || 'Swathi'} />
            <InfoField label="Email" value={user?.email || 'swathi.donor@gmail.com'} />
            <InfoField label="Role" value={user?.role || 'donor'} />
          </div>
        </div>

        <div className="card p-6">
          <SectionHeader
            icon={MapPin}
            title="Contact & Location"
            description="Location details used for donation matching."
            tone="emerald"
          />

          <div className="mt-5 grid gap-4">
            <InfoField label="Phone" value={user?.phone || '9876543210'} />
            <InfoField label="City" value={user?.location?.city || 'Tiruvannamalai'} />
            <InfoField label="State" value={user?.location?.state || 'Tamil Nadu'} />
          </div>
        </div>

        <div className="card p-6">
          <SectionHeader
            icon={Bell}
            title="Notification Preferences"
            description="Control updates about matches, delivery, and acknowledgements."
            tone="amber"
          />

          <div className="mt-5 space-y-4">
            <ToggleRow
              icon={Mail}
              title="Email alerts"
              description="Receive important donation updates by email."
              enabled={emailAlerts}
              onChange={() => setEmailAlerts((prev) => !prev)}
            />

            <ToggleRow
              icon={Heart}
              title="Match alerts"
              description="Notify when your donation is matched with an NGO."
              enabled={matchAlerts}
              onChange={() => setMatchAlerts((prev) => !prev)}
            />

            <ToggleRow
              icon={CheckCircle2}
              title="Delivery alerts"
              description="Notify when your donation is delivered or acknowledged."
              enabled={deliveryAlerts}
              onChange={() => setDeliveryAlerts((prev) => !prev)}
            />
          </div>
        </div>

        <div className="card p-6">
          <SectionHeader
            icon={Settings}
            title="Donation Preferences"
            description="Current donor-side SDMS feature availability."
            tone="purple"
          />

          <div className="mt-5 space-y-3">
            <StatusItem label="Submit donations" value="Enabled" />
            <StatusItem label="Upload files" value="Enabled" />
            <StatusItem label="QR tracking" value="Enabled" />
            <StatusItem label="Acknowledge delivery" value="Enabled" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ icon: Icon, title, description, tone }) {
  const toneClasses = {
    blue: 'bg-blue-50 text-blue-700',
    emerald: 'bg-emerald-50 text-emerald-700',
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
    neutral: 'text-blue-700 bg-blue-50',
    positive: 'text-emerald-700 bg-emerald-50',
  }[tone];

  return (
    <div className="card p-5">
      <div className={`mb-3 inline-flex rounded-xl p-2 ${toneClasses}`}>
        <Icon size={18} />
      </div>
      <p className="font-display text-xl font-semibold text-forest-950">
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
            ? 'border border-blue-200 bg-blue-50 font-semibold text-blue-800'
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
          enabled ? 'bg-blue-600' : 'bg-forest-200'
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