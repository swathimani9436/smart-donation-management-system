import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Gift,
  HeartHandshake,
  Users,
  ClipboardCheck,
  Settings,
  LogOut,
  ShieldCheck,
  Bell,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar() {
  const { user, logout } = useAuth();

  const role = user?.role;

  const donorLinks = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/donor' },
    { name: 'My Donations', icon: Gift, path: '/donor/donations' },
    { name: 'Track Donation', icon: ClipboardCheck, path: '/donor/track' },
    { name: 'Notifications', icon: Bell, path: '/donor/notifications' },
    { name: 'Settings', icon: Settings, path: '/donor/settings' },
  ];

  const ngoLinks = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/ngo' },
    { name: 'Needs', icon: HeartHandshake, path: '/ngo/needs' },
    { name: 'Beneficiaries', icon: Users, path: '/ngo/beneficiaries' },
    { name: 'Matches', icon: Gift, path: '/ngo/matches' },
    { name: 'Allocations', icon: ClipboardCheck, path: '/ngo/allocations' },
    { name: 'Notifications', icon: Bell, path: '/ngo/notifications' },
    { name: 'Settings', icon: Settings, path: '/ngo/settings' },
  ];

  const adminLinks = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
    { name: 'NGO Verification', icon: ClipboardCheck, path: '/admin/ngos' },
    { name: 'Users', icon: Users, path: '/admin/users' },
    {
      name: 'Beneficiary Audit',
      icon: HeartHandshake,
      path: '/admin/beneficiaries',
    },
    {
      name: 'Fraud Monitoring',
      icon: ShieldAlert,
      path: '/admin/fraud',
    },
    { name: 'Notifications', icon: Bell, path: '/admin/notifications' },
    { name: 'Settings', icon: ShieldCheck, path: '/admin/settings' },
  ];

  const menu =
    role === 'admin'
      ? adminLinks
      : role === 'ngo'
      ? ngoLinks
      : donorLinks;

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-72 flex-col bg-slate-900 text-white shadow-xl">
      <div className="border-b border-slate-700 p-6">
        <h1 className="text-2xl font-bold text-blue-400">SDMS</h1>
        <p className="mt-1 text-sm text-slate-400">
          Smart Donation Management System
        </p>
      </div>

      <nav className="mt-6 flex-1 overflow-y-auto px-4">
        <div className="flex flex-col gap-2">
          {menu.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === `/${role}`}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 transition ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-200 hover:bg-slate-800'
                }`
              }
            >
              <item.icon size={20} />
              <span>{item.name}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="border-t border-slate-700 p-4">
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl bg-red-600 px-4 py-3 transition hover:bg-red-700"
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </aside>
  );
}