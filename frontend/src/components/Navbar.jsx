import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { formatRelativeTime } from '../utils/timeAgo';
import { PawIcon, ArrowRightIcon, BellIcon } from './Icons';

export default function Navbar() {
  const {
    isAuthenticated,
    user,
    logout,
    getDashboardPath,
    unreadCount,
    refreshUnreadCount,
    showToast,
  } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const bellRef = useRef(null);
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    if (!bellOpen) return;
    const handleClickOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setBellOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [bellOpen]);

  const toggleBell = async () => {
    const next = !bellOpen;
    setBellOpen(next);
    if (next) {
      setLoadingNotifs(true);
      try {
        const data = await apiRequest('/api/notifications');
        setNotifications(Array.isArray(data) ? data.slice(0, 6) : []);
      } catch {
        setNotifications([]);
      } finally {
        setLoadingNotifs(false);
      }
    }
  };

  const handleNotificationClick = async (notif) => {
    setBellOpen(false);
    closeMenu();
    if (!notif.isRead) {
      try {
        await apiRequest(`/api/notifications/${notif._id}/read`, { method: 'PUT' });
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

  return (
    <header className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="container navbar-inner">
        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          <span className="navbar-logo-mark">
            <PawIcon size={20} />
          </span>
          <span>Forever Home</span>
        </Link>

        <div className="navbar-right-controls">
          {isAuthenticated && (
            <div className="notif-wrapper" ref={bellRef}>
              <button
                type="button"
                className="notif-bell-btn"
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={bellOpen}
                aria-haspopup="true"
                onClick={toggleBell}
              >
                <BellIcon size={19} />
                {unreadCount > 0 && (
                  <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
                )}
              </button>

              {bellOpen && (
                <div className="notif-dropdown" role="menu" aria-label="Recent notifications">
                  <div className="notif-dropdown-header">
                    <strong>Notifications</strong>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="notif-mark-all-btn"
                        onClick={handleMarkAllRead}
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="notif-dropdown-body">
                    {loadingNotifs ? (
                      <p className="notif-empty">Loading...</p>
                    ) : notifications.length === 0 ? (
                      <p className="notif-empty">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          role="menuitem"
                          className={`notif-item ${!n.isRead ? 'unread' : ''}`}
                          onClick={() => handleNotificationClick(n)}
                        >
                          <span className="notif-item-msg">{n.message}</span>
                          <span className="notif-item-time">{formatRelativeTime(n.createdAt)}</span>
                        </button>
                      ))
                    )}
                  </div>

                  <Link
                    to="/notifications"
                    className="notif-dropdown-footer"
                    onClick={() => {
                      setBellOpen(false);
                      closeMenu();
                    }}
                  >
                    View all notifications →
                  </Link>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            className="navbar-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>

        <nav className={`navbar-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end className="nav-link" onClick={closeMenu}>
            Home
          </NavLink>
          <NavLink to="/animals" className="nav-link" onClick={closeMenu}>
            Explore Pets
          </NavLink>
          <NavLink to="/quiz" className="nav-link" onClick={closeMenu}>
            Find Your Match
          </NavLink>

          {isAuthenticated ? (
            <>
              {user?.role === 'applicant' && (
                <NavLink to="/favorites" className="nav-link" onClick={closeMenu}>
                  Favourites
                </NavLink>
              )}
              <NavLink
                to={getDashboardPath(user.role)}
                className="nav-link"
                onClick={closeMenu}
              >
                Dashboard
              </NavLink>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  closeMenu();
                  logout();
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link" onClick={closeMenu}>
                Login
              </NavLink>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                Get Started <ArrowRightIcon size={14} />
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
