import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Users,
  ShieldCheck,
  Building2,
  Heart,
  RefreshCw,
  Power,
  PowerOff,
} from 'lucide-react';

import { getAllUsers, toggleUserActive } from '../../api/admin';
import { useToast } from '../../context/ToastContext';
import { PageLoader, EmptyState, Spinner } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';

const ROLES = ['all', 'donor', 'ngo', 'admin'];

export default function AdminUsers() {
  const { showToast } = useToast();

  const [users, setUsers] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [actingId, setActingId] = useState(null);

  const load = (params = {}) => {
    getAllUsers(params)
      .then((res) => setUsers(res?.payload?.users || res?.users || []))
      .catch((err) => showToast(err.message || 'Unable to load users', 'error'));
  };

  useEffect(() => {
    load();
  }, []);

  const filteredUsers = useMemo(() => {
    if (!users) return [];

    const term = search.toLowerCase().trim();

    return users.filter((user) => {
      const matchesSearch =
        !term ||
        user.name?.toLowerCase().includes(term) ||
        user.email?.toLowerCase().includes(term) ||
        user.phone?.toLowerCase().includes(term) ||
        user.location?.city?.toLowerCase().includes(term);

      const matchesRole = roleFilter === 'all' || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const stats = useMemo(() => {
    const list = users || [];

    return {
      total: list.length,
      donors: list.filter((u) => u.role === 'donor').length,
      ngos: list.filter((u) => u.role === 'ngo').length,
      admins: list.filter((u) => u.role === 'admin').length,
      active: list.filter((u) => u.isActive).length,
    };
  }, [users]);

  const handleToggle = async (userId) => {
    setActingId(userId);

    try {
      await toggleUserActive(userId);
      showToast('User status updated successfully', 'success');
      load();
    } catch (err) {
      showToast(err.message || 'Unable to update user', 'error');
    } finally {
      setActingId(null);
    }
  };

  if (users === null) return <PageLoader />;

  return (
    <div className="max-w-6xl">
      <section className="rounded-3xl bg-gradient-to-br from-slate-800 via-slate-900 to-black p-8 text-white shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
              Admin Control Center
            </p>

            <h1 className="text-3xl font-bold">Users</h1>

            <p className="mt-3 max-w-2xl text-slate-300">
              Search, filter, and manage donor, NGO, and administrator accounts
              across the SDMS platform.
            </p>
          </div>

          <button
            onClick={() => load()}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={Users} label="Total users" value={stats.total} />
        <StatCard icon={Heart} label="Donors" value={stats.donors} tone="info" />
        <StatCard icon={Building2} label="NGOs" value={stats.ngos} tone="positive" />
        <StatCard icon={ShieldCheck} label="Admins" value={stats.admins} tone="warning" />
        <StatCard icon={Power} label="Active" value={stats.active} tone="positive" />
      </div>

      <div className="mt-6 grid gap-4 rounded-2xl border border-forest-100 bg-white p-4 shadow-sm lg:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
          />

          <input
            className="w-full rounded-xl border border-forest-100 bg-paper-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
            placeholder="Search by name, email, phone, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="w-full rounded-xl border border-forest-100 bg-paper-50 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {role === 'all' ? 'All roles' : role.toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6">
        {filteredUsers.length === 0 ? (
          <EmptyState
            title="No users found"
            description="Try changing your search or role filter."
          />
        ) : (
          <div className="grid gap-4">
            {filteredUsers.map((user) => (
              <UserCard
                key={user._id}
                user={user}
                actingId={actingId}
                onToggle={() => handleToggle(user._id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function UserCard({ user, actingId, onToggle }) {
  const initials = getInitials(user.name);
  const isActing = actingId === user._id;

  return (
    <div className="rounded-3xl border border-forest-100 bg-white p-5 shadow-sm transition hover:shadow-lg">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-lg font-bold text-blue-700">
            {initials}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-forest-950">
                {user.name}
              </h2>

              <Badge value={user.role} />
              <Badge value={user.isActive ? 'Active' : 'Inactive'} />
            </div>

            <p className="mt-1 text-sm text-forest-500">{user.email}</p>

            <p className="mt-1 text-xs text-forest-400">
              {user.phone || 'No phone'} · {user.location?.city || 'Unknown city'}
              {user.location?.state ? `, ${user.location.state}` : ''}
            </p>
          </div>
        </div>

        <button
          onClick={onToggle}
          disabled={isActing}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${
            user.isActive
              ? 'border border-red-100 bg-red-50 text-red-700 hover:bg-red-100'
              : 'bg-emerald-600 text-white hover:bg-emerald-700'
          }`}
        >
          {isActing ? (
            <Spinner size={16} />
          ) : user.isActive ? (
            <PowerOff size={16} />
          ) : (
            <Power size={16} />
          )}

          {user.isActive ? 'Deactivate' : 'Activate'}
        </button>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone = 'neutral' }) {
  const toneClasses = {
    neutral: 'text-forest-600 bg-forest-50',
    warning: 'text-amber-700 bg-amber-50',
    positive: 'text-emerald-700 bg-emerald-50',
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

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';
}