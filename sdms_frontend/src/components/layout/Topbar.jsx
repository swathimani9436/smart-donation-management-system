import { useEffect, useState } from 'react';
import { Menu, Bell, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { getUnreadNotificationCount } from '../../api/notifications';

export default function Topbar() {
  const { user } = useAuth();
  const { latestNotification } = useNotification();

  const [unreadCount, setUnreadCount] = useState(0);

  const notificationPath =
    user?.role === 'admin'
      ? '/admin/notifications'
      : user?.role === 'ngo'
      ? '/ngo/notifications'
      : '/donor/notifications';

  const fetchUnreadCount = async () => {
    try {
      const response = await getUnreadNotificationCount();

      if (response?.payload?.unreadCount !== undefined) {
        setUnreadCount(response.payload.unreadCount);
      }
    } catch (error) {
      console.error('Unable to fetch unread notifications.', error);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
  }, [user?._id]);

  useEffect(() => {
    if (latestNotification) {
      setUnreadCount((prev) => prev + 1);
    }
  }, [latestNotification]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button className="rounded-lg border border-slate-200 p-2 lg:hidden">
            <Menu size={20} />
          </button>

          <div className="hidden w-80 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
            <Search size={18} className="text-slate-400" />

            <input
              className="w-full bg-transparent text-sm outline-none"
              placeholder="Search donations, NGOs, beneficiaries..."
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to={notificationPath}
            className="relative rounded-xl border border-slate-200 p-2 transition hover:bg-slate-50"
          >
            <Bell size={20} />

            {unreadCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {user?.name || 'SDMS User'}
              </p>

              <p className="text-xs capitalize text-slate-500">
                {user?.role || 'user'}
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 font-bold text-white">
              {(user?.name || 'S').charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}