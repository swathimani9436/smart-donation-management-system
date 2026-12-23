import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Filter,
  Info,
  MailCheck,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';

import {
  deleteNotification,
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../api/notifications';
import { EmptyState, PageLoader, Spinner } from '../../components/ui/Feedback';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../context/ToastContext';

const FILTERS = ['All', 'Unread', 'success', 'warning', 'info'];

function getNotificationIcon(type) {
  if (type === 'success') return <CheckCircle2 size={20} className="text-forest-600" />;
  if (type === 'warning') return <AlertTriangle size={20} className="text-amber-600" />;
  return <Info size={20} className="text-forest-500" />;
}

function formatNotificationDate(dateValue) {
  if (!dateValue) return 'Recently';

  return new Date(dateValue).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function NotificationCenter() {
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const fetchNotifications = async () => {
    setIsLoading(true);
    try {
      const params = {};

      if (activeFilter === 'Unread') {
        params.isRead = false;
      } else if (activeFilter !== 'All') {
        params.type = activeFilter;
      }

      const { payload } = await getMyNotifications(params);

      setNotifications(payload.notifications || []);
      setUnreadCount(payload.unreadCount || 0);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFilter]);

  const visibleNotifications = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    if (!keyword) return notifications;

    return notifications.filter((item) => {
      const title = item.title?.toLowerCase() || '';
      const message = item.message?.toLowerCase() || '';

      return title.includes(keyword) || message.includes(keyword);
    });
  }, [notifications, searchTerm]);

  const handleMarkAsRead = async (notificationId) => {
    setActionLoadingId(notificationId);
    try {
      await markNotificationAsRead(notificationId);

      setNotifications((prev) =>
        prev.map((item) =>
          item._id === notificationId ? { ...item, isRead: true } : item
        )
      );

      setUnreadCount((prev) => Math.max(prev - 1, 0));
      showToast('Notification marked as read', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    setIsMarkingAll(true);
    try {
      await markAllNotificationsAsRead();

      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      showToast('All notifications marked as read', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleDelete = async (notificationId) => {
    setActionLoadingId(notificationId);
    try {
      await deleteNotification(notificationId);

      setNotifications((prev) => {
        const removedNotification = prev.find((item) => item._id === notificationId);

        if (removedNotification && !removedNotification.isRead) {
          setUnreadCount((count) => Math.max(count - 1, 0));
        }

        return prev.filter((item) => item._id !== notificationId);
      });

      showToast('Notification deleted', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <h1 className="font-display text-2xl font-semibold text-forest-950">
            Notification Center
          </h1>
          <p className="mt-1 text-sm text-forest-500">
            View system updates for donations, needs, matching, verification, and allocations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchNotifications}
            className="btn-secondary inline-flex items-center gap-2"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={isMarkingAll || unreadCount === 0}
            className="btn-primary inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isMarkingAll ? <Spinner size={16} className="text-paper-50" /> : <MailCheck size={16} />}
            Mark all read
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm text-forest-500">Total notifications</p>
          <p className="mt-2 font-display text-3xl font-semibold text-forest-950">
            {notifications.length}
          </p>
        </div>

        <div className="card p-5">
          <p className="text-sm text-forest-500">Unread notifications</p>
          <p className="mt-2 font-display text-3xl font-semibold text-forest-950">
            {unreadCount}
          </p>
        </div>

        <div className="card p-5">
          <p className="text-sm text-forest-500">Selected filter</p>
          <p className="mt-3">
            <Badge value={activeFilter} />
          </p>
        </div>
      </div>

      <div className="card mt-6 p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <label className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
            />
            <input
              className="input-field pl-10"
              placeholder="Search notification title or message..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </label>

          <label className="relative">
            <Filter
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-forest-400"
            />
            <select
              className="input-field pl-10"
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
            >
              {FILTERS.map((filter) => (
                <option key={filter} value={filter}>
                  {filter === 'success' ? 'Success' : filter === 'warning' ? 'Warning' : filter === 'info' ? 'Info' : filter}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <PageLoader />
        ) : visibleNotifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications found"
            description="New donation, matching, verification, and allocation alerts will appear here."
          />
        ) : (
          <div className="space-y-3">
            {visibleNotifications.map((notification) => (
              <article
                key={notification._id}
                className={`card p-5 transition ${
                  notification.isRead ? 'opacity-80' : 'ring-1 ring-forest-200'
                }`}
              >
                <div className="flex gap-4">
                  <div className="mt-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-paper-100">
                    {getNotificationIcon(notification.type)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-base font-semibold text-forest-950">
                            {notification.title}
                          </h2>

                          {!notification.isRead && <Badge value="Unread" tone="warning" />}
                          {notification.type && <Badge value={notification.type} />}
                        </div>

                        <p className="mt-1 text-sm leading-6 text-forest-600">
                          {notification.message}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <p className="inline-flex items-center gap-2 text-xs text-forest-500">
                        <Clock size={14} />
                        {formatNotificationDate(notification.createdAt)}
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {!notification.isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsRead(notification._id)}
                            disabled={actionLoadingId === notification._id}
                            className="btn-secondary inline-flex items-center gap-2 text-sm"
                          >
                            {actionLoadingId === notification._id ? (
                              <Spinner size={14} />
                            ) : (
                              <MailCheck size={14} />
                            )}
                            Mark read
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDelete(notification._id)}
                          disabled={actionLoadingId === notification._id}
                          className="inline-flex items-center gap-2 rounded-lg border border-clay-200 px-3 py-2 text-sm font-medium text-clay-600 hover:bg-clay-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {actionLoadingId === notification._id ? (
                            <Spinner size={14} className="text-clay-600" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}