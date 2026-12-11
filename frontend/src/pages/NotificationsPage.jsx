import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatRelativeTime } from '../utils/timeAgo';
import Loader from '../components/Loader';
import { BellIcon } from '../components/Icons';

export default function NotificationsPage() {
  const { refreshUnreadCount, showToast } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/notifications');
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleOpen = async (notif) => {
    if (!notif.isRead) {
      try {
        await apiRequest(`/api/notifications/${notif._id}/read`, { method: 'PUT' });
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        refreshUnreadCount();
      } catch {
        // Non-blocking
      }
    }
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PUT' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      refreshUnreadCount();
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/api/notifications/${id}`, { method: 'DELETE' });
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      refreshUnreadCount();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const hasUnread = notifications.some((n) => !n.isRead);

  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      <div className="page-header">
        <div>
          <h1>
            Your <span className="highlight-word">Notifications</span>
          </h1>
          <p style={{ color: 'var(--ink-soft)' }}>
            Updates on your applications and shelter activity.
          </p>
        </div>
        {hasUnread && (
          <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <Loader text="Loading notifications..." />
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : notifications.length === 0 ? (
        <div className="empty-state">
          <BellIcon size={40} />
          <h3 style={{ marginTop: '0.5rem' }}>You&apos;re all caught up!</h3>
          <p>New updates about applications or shelter visits will appear here.</p>
        </div>
      ) : (
        <div className="applications-list">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`application-card notif-page-card ${!n.isRead ? 'unread' : ''}`}
            >
              <div className="application-body">
                <div className="application-header">
                  <div>
                    <p style={{ fontWeight: n.isRead ? 500 : 700, color: 'var(--ink)' }}>
                      {n.message}
                    </p>
                    <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                      {formatRelativeTime(n.createdAt)} •{' '}
                      {new Date(n.createdAt).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    {!n.isRead && <span className="collar-tag tag-terracotta">New</span>}
                    {n.link && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleOpen(n)}
                      >
                        Open
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleDelete(n._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
