import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Heart,
  ClipboardList,
  ShieldCheck,
  Package,
  TrendingUp,
  Activity,
  Award,
  Building2,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';

import { getAnalytics } from '../../api/admin';
import { useToast } from '../../context/ToastContext';
import { PageLoader } from '../../components/ui/Feedback';

export default function AdminOverview() {
  const { showToast } = useToast();
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    getAnalytics()
      .then(({ payload }) => setAnalytics(payload.analytics))
      .catch((err) => showToast(err.message, 'error'));
  }, []);

  const prepared = useMemo(() => {
    if (!analytics) return null;

    return {
      users: analytics.users || {},
      donations: analytics.donations || {},
      needs: analytics.needs || {},
      beneficiaries: analytics.beneficiaries || {},
      allocations: analytics.allocations || {},
      impact: analytics.impact || {},
      leaderboards: analytics.leaderboards || {},
      recentActivity: analytics.recentActivity || {},
    };
  }, [analytics]);

  if (!prepared) return <PageLoader />;

  const {
    users,
    donations,
    needs,
    beneficiaries,
    allocations,
    impact,
    leaderboards,
    recentActivity,
  } = prepared;

  return (
    <div className="max-w-7xl">
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-900 to-emerald-900 p-8 text-white shadow-xl">
        <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
          Admin Analytics
        </p>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Platform Overview</h1>
            <p className="mt-3 max-w-3xl text-blue-100">
              Monitor donors, NGOs, donations, beneficiaries, allocation status,
              impact score, and platform performance.
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 px-5 py-4">
            <p className="text-sm text-blue-100">Overall Impact Score</p>
            <p className="mt-1 text-3xl font-bold">
              {impact.overallImpactScore ?? 0}
            </p>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total Donors" value={users.totalDonors ?? 0} />
        <StatCard icon={Building2} label="Verified NGOs" value={users.verifiedNGOs ?? 0} tone="positive" />
        <StatCard icon={ClipboardList} label="Pending NGOs" value={users.pendingNGOs ?? 0} tone="warning" />
        <StatCard icon={Package} label="Total Donations" value={donations.totalDonations ?? 0} />
        <StatCard icon={CheckCircle2} label="Completed Donations" value={donations.completedDonations ?? 0} tone="positive" />
        <StatCard icon={TrendingUp} label="Donation Completion" value={`${donations.completionRate ?? 0}%`} tone="positive" />
        <StatCard icon={Heart} label="Total Needs" value={needs.totalNeeds ?? 0} />
        <StatCard icon={TrendingUp} label="Need Fulfillment" value={`${needs.fulfillmentRate ?? 0}%`} tone="positive" />
        <StatCard icon={Users} label="Beneficiaries" value={beneficiaries.totalBeneficiaries ?? 0} />
        <StatCard icon={ShieldCheck} label="Verified Beneficiaries" value={beneficiaries.verifiedBeneficiaries ?? 0} tone="positive" />
        <StatCard icon={AlertTriangle} label="High Risk Beneficiaries" value={beneficiaries.highRiskBeneficiaries ?? 0} tone="danger" />
        <StatCard icon={Activity} label="Delivery Confirmation" value={`${allocations.deliveryConfirmationRate ?? 0}%`} tone="positive" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <BarTrendCard
            title="Monthly Donation Trend"
            subtitle="Last 12 months donation volume"
            data={donations.monthlyDonationTrend || []}
          />
        </div>

        <ImpactCard impact={impact} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Donation Status Distribution"
          data={donations.chartStatusBreakdown || donations.donationStatusBreakdown || []}
        />

        <ChartCard
          title="Donation Category Distribution"
          data={donations.chartCategoryBreakdown || donations.donationCategoryBreakdown || []}
        />

        <ChartCard
          title="Need Status Distribution"
          data={needs.chartNeedStatusBreakdown || needs.needStatusBreakdown || []}
        />

        <ChartCard
          title="Allocation Status Distribution"
          data={allocations.chartAllocationStatusBreakdown || allocations.allocationStatusBreakdown || []}
        />

        <ChartCard
          title="Beneficiary Risk Distribution"
          data={beneficiaries.chartBeneficiaryRiskBreakdown || beneficiaries.beneficiaryRiskBreakdown || []}
        />

        <div className="card p-6">
          <h2 className="font-display text-lg font-semibold text-forest-900">
            Platform Health Summary
          </h2>

          <div className="mt-5 space-y-3">
            <ProgressRow label="Donation completion" value={donations.completionRate ?? 0} />
            <ProgressRow label="Need fulfillment" value={needs.fulfillmentRate ?? 0} />
            <ProgressRow label="Beneficiary fulfillment" value={beneficiaries.beneficiaryFulfillmentRate ?? 0} />
            <ProgressRow label="Delivery confirmation" value={allocations.deliveryConfirmationRate ?? 0} />
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <LeaderboardCard
          title="Top Donors"
          icon={Award}
          data={leaderboards.topDonors || []}
          primaryField="stats.totalDonations"
          secondaryLabel="donations"
        />

        <LeaderboardCard
          title="Top NGOs"
          icon={Building2}
          data={leaderboards.topNGOs || []}
          primaryField="stats.totalNeedsPosted"
          secondaryLabel="needs posted"
        />
      </div>

      <div className="mt-6">
        <RecentDonationsCard donations={recentActivity.recentDonations || []} />
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone = 'neutral' }) {
  const toneClasses = {
    neutral: 'text-blue-700 bg-blue-50',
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

function ChartCard({ title, data }) {
  const normalized = normalizeChartData(data);
  const total = normalized.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="card p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-2 text-blue-700">
          <BarChart3 size={20} />
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold text-forest-900">
            {title}
          </h2>
          <p className="text-sm text-forest-500">
            Total records: {total}
          </p>
        </div>
      </div>

      {normalized.length === 0 ? (
        <p className="mt-5 text-sm text-forest-400">No data available yet.</p>
      ) : (
        <div className="mt-5 space-y-4">
          {normalized.map((item) => {
            const percent = total ? Math.round((item.value / total) * 100) : 0;

            return (
              <div key={item.label}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-forest-700">{item.label}</span>
                  <span className="font-semibold text-forest-950">
                    {item.value} ({percent}%)
                  </span>
                </div>

                <div className="h-3 rounded-full bg-forest-50">
                  <div
                    className="h-3 rounded-full bg-emerald-600"
                    style={{ width: `${Math.max(percent, 4)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BarTrendCard({ title, subtitle, data }) {
  const max = Math.max(...data.map((item) => item.value || 0), 1);

  return (
    <div className="card p-6">
      <h2 className="font-display text-lg font-semibold text-forest-900">
        {title}
      </h2>
      <p className="text-sm text-forest-500">{subtitle}</p>

      <div className="mt-6 flex h-64 items-end gap-3 overflow-x-auto">
        {data.map((item) => {
          const height = Math.max((item.value / max) * 100, item.value ? 8 : 3);

          return (
            <div key={item.label} className="flex min-w-[58px] flex-1 flex-col items-center gap-2">
              <div className="flex h-48 w-full items-end rounded-xl bg-forest-50 px-2">
                <div
                  className="w-full rounded-t-xl bg-blue-600"
                  style={{ height: `${height}%` }}
                  title={`${item.label}: ${item.value}`}
                />
              </div>
              <p className="text-center text-[11px] text-forest-500">
                {item.label}
              </p>
              <p className="text-xs font-semibold text-forest-900">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ImpactCard({ impact }) {
  return (
    <div className="card p-6">
      <h2 className="font-display text-lg font-semibold text-forest-900">
        Impact Summary
      </h2>

      <div className="mt-5 space-y-4">
        <MiniMetric label="Families helped" value={impact.familiesHelped ?? 0} />
        <MiniMetric label="Beneficiaries helped" value={impact.beneficiariesHelped ?? 0} />
        <MiniMetric label="Overall impact score" value={impact.overallImpactScore ?? 0} />
      </div>
    </div>
  );
}

function MiniMetric({ label, value }) {
  return (
    <div className="rounded-2xl bg-forest-50 p-5">
      <p className="font-display text-2xl font-semibold text-forest-950">
        {value}
      </p>
      <p className="mt-1 text-sm text-forest-500">{label}</p>
    </div>
  );
}

function ProgressRow({ label, value }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-forest-600">{label}</span>
        <span className="font-semibold text-forest-950">{value}%</span>
      </div>
      <div className="h-3 rounded-full bg-forest-50">
        <div
          className="h-3 rounded-full bg-emerald-600"
          style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
        />
      </div>
    </div>
  );
}

function LeaderboardCard({ title, icon: Icon, data, primaryField, secondaryLabel }) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-amber-50 p-2 text-amber-700">
          <Icon size={20} />
        </div>
        <h2 className="font-display text-lg font-semibold text-forest-900">
          {title}
        </h2>
      </div>

      {data.length === 0 ? (
        <p className="mt-5 text-sm text-forest-400">No data available yet.</p>
      ) : (
        <div className="mt-5 divide-y divide-forest-100">
          {data.map((item, index) => (
            <div key={item._id || item.registrationId || item.name} className="flex items-center justify-between py-3">
              <div>
                <p className="font-semibold text-forest-950">
                  #{index + 1} {item.name}
                </p>
                <p className="text-xs text-forest-500">
                  {item.registrationId || 'No registration ID'}
                </p>
              </div>
              <span className="rounded-full bg-forest-50 px-3 py-1 text-sm font-semibold text-forest-800">
                {getNestedValue(item, primaryField) || 0} {secondaryLabel}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RecentDonationsCard({ donations }) {
  return (
    <div className="card p-6">
      <h2 className="font-display text-lg font-semibold text-forest-900">
        Recent Donations
      </h2>

      {donations.length === 0 ? (
        <p className="mt-5 text-sm text-forest-400">No recent donations yet.</p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-forest-100 text-forest-500">
                <th className="py-3 pr-4 font-medium">Tracking ID</th>
                <th className="py-3 pr-4 font-medium">Title</th>
                <th className="py-3 pr-4 font-medium">Category</th>
                <th className="py-3 pr-4 font-medium">Donor</th>
                <th className="py-3 pr-4 font-medium">Matched NGO</th>
                <th className="py-3 pr-4 font-medium">Status</th>
              </tr>
            </thead>

            <tbody>
              {donations.map((donation) => (
                <tr key={donation._id} className="border-b border-forest-50">
                  <td className="py-3 pr-4 font-mono text-xs text-forest-700">
                    {donation.trackingId}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-forest-950">
                    {donation.title}
                  </td>
                  <td className="py-3 pr-4 text-forest-600">{donation.category}</td>
                  <td className="py-3 pr-4 text-forest-600">
                    {donation.donor?.name || 'Unknown'}
                  </td>
                  <td className="py-3 pr-4 text-forest-600">
                    {donation.matchedNGO?.name || 'Not matched'}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {donation.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function normalizeChartData(data) {
  return data.map((item) => ({
    label: item.label || item._id || 'Unknown',
    value: item.value ?? item.count ?? 0,
  }));
}

function getNestedValue(obj, path) {
  return path.split('.').reduce((acc, key) => acc?.[key], obj);
}