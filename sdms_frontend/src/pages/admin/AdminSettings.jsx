import { useState } from 'react';
import {
  Settings,
  ShieldCheck,
  User,
  Mail,
  Bell,
  Download,
  Database,
  Lock,
  Save,
  CheckCircle2,
  BadgeCheck,
} from 'lucide-react';

import { exportDonationsCSV } from '../../api/admin';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminSettings() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [systemAlerts, setSystemAlerts] = useState(true);
  const [auditMode, setAuditMode] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const handleSave = () => {
    showToast('Settings saved successfully', 'success');
  };

  const handleExportCSV = async () => {
    setIsExporting(true);

    try {
      const blob = await exportDonationsCSV();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `sdms-donations-report-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      showToast('Donation report exported successfully', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to export report', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="max-w-6xl">
      <section className="rounded-3xl bg-gradient-to-br from-slate-800 via-slate-900 to-black p-8 text-white shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
              Platform Configuration
            </p>

            <h1 className="text-3xl font-bold">Admin Settings</h1>

            <p className="mt-3 max-w-2xl text-slate-300">
              Manage admin profile, notification preferences, audit controls,
              and platform reports.
            </p>
          </div>

          <button
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            <Save size={17} />
            Save settings
          </button>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ShieldCheck} label="Admin access" value="Enabled" />
        <StatCard icon={Database} label="Database" value="Connected" tone="positive" />
        <StatCard icon={Bell} label="Alerts" value={systemAlerts ? 'On' : 'Off'} tone="warning" />
        <StatCard icon={CheckCircle2} label="Version" value="v1.0" tone="positive" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2 text-blue-700">
              <User size={20} />
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-forest-950">
                Admin Profile
              </h2>
              <p className="text-sm text-forest-500">
                Current logged-in administrator details.
              </p>
            </div>
          </div>

          <div className="grid gap-4">
            <InfoField
              label="Registration ID"
              value={user?.registrationId || 'Generated after registration'}
              highlight
            />
            <InfoField label="Name" value={user?.name || 'SDMS Admin'} />
            <InfoField label="Email" value={user?.email || 'admin@sdms.com'} />
            <InfoField label="Role" value={user?.role || 'admin'} />
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <Settings size={20} />
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-forest-950">
                Notification Preferences
              </h2>
              <p className="text-sm text-forest-500">
                Control admin-side alerts and system updates.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <ToggleRow
              icon={Mail}
              title="Email alerts"
              description="Receive NGO verification and report alerts."
              enabled={emailAlerts}
              onChange={() => setEmailAlerts((prev) => !prev)}
            />

            <ToggleRow
              icon={Bell}
              title="System notifications"
              description="Show platform alerts inside the dashboard."
              enabled={systemAlerts}
              onChange={() => setSystemAlerts((prev) => !prev)}
            />

            <ToggleRow
              icon={Lock}
              title="Audit mode"
              description="Keep verification and allocation actions traceable."
              enabled={auditMode}
              onChange={() => setAuditMode((prev) => !prev)}
            />
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-2 text-amber-700">
              <Database size={20} />
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-forest-950">
                Reports
              </h2>
              <p className="text-sm text-forest-500">
                Export platform donation data for review.
              </p>
            </div>
          </div>

          <button
            onClick={handleExportCSV}
            disabled={isExporting}
            className="btn-primary w-full justify-center"
          >
            <Download size={17} />
            {isExporting ? 'Exporting...' : 'Export Donation CSV'}
          </button>
        </div>

        <div className="card p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-purple-50 p-2 text-purple-700">
              <ShieldCheck size={20} />
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-forest-950">
                Platform Status
              </h2>
              <p className="text-sm text-forest-500">
                Current SDMS operational configuration.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <StatusItem label="Authentication" value="JWT enabled" />
            <StatusItem label="Tracking" value="QR enabled" />
            <StatusItem label="Matching engine" value="Active" />
            <StatusItem label="Allocation engine" value="Active" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone = 'neutral' }) {
  const toneClasses = {
    neutral: 'text-blue-700 bg-blue-50',
    positive: 'text-emerald-700 bg-emerald-50',
    warning: 'text-amber-700 bg-amber-50',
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