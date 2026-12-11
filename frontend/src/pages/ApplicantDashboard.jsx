import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, getImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatRelativeTime, getISTGreeting } from '../utils/timeAgo';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import {
  ClipboardIcon,
  ClockIcon,
  CheckCircleIcon,
  PawIcon,
  ArrowRightIcon,
} from '../components/Icons';

function formatISTDateTime(dateVal) {
  if (!dateVal) return '';
  return new Date(dateVal).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function ApplicantDashboard() {
  const { user, logout, showToast, refreshUnreadCount } = useAuth();
  const [applications, setApplications] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [appsData, visitsData] = await Promise.all([
        apiRequest('/api/applications/my-applications'),
        apiRequest('/api/visits/my-visits'),
      ]);
      setApplications(Array.isArray(appsData) ? appsData : []);
      setVisits(Array.isArray(visitsData) ? visitsData : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConfirmCancelVisit = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiRequest(`/api/visits/${cancelTarget._id}/cancel`, { method: 'PUT' });
      showToast('Visit cancelled.', 'info');
      setCancelTarget(null);
      refreshUnreadCount();
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  const total = applications.length;
  const pending = applications.filter((a) => a.status === 'Pending').length;
  const approved = applications.filter((a) => a.status === 'Approved').length;
  const rejected = applications.filter((a) => a.status === 'Rejected').length;

  const recentActivity = [
    ...applications.map((a) => ({
      id: `app-${a._id}`,
      text: `${a.applicationType} application for ${a.animal?.name || 'a pet'} (${a.status})`,
      date: a.updatedAt || a.createdAt,
    })),
    ...visits.map((v) => ({
      id: `visit-${v._id}`,
      text: `Shelter visit for ${v.animal?.name || 'a pet'} (${v.status})`,
      date: v.updatedAt || v.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 4);

  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      <div className="dashboard-banner rangoli-bg">
        <div>
          <h1>
            {getISTGreeting()}, <span className="highlight-word">{user?.name}</span>!
          </h1>
          <p style={{ color: 'var(--ink-soft)' }}>
            Track your adoption, foster applications, and scheduled shelter visits.
          </p>
        </div>
        <div className="dashboard-actions">
          <Link to="/animals" className="btn btn-primary btn-sm">
            Explore Pets <ArrowRightIcon size={14} />
          </Link>
          <Link to="/profile" className="btn btn-outline btn-sm">
            Edit Profile
          </Link>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => logout()}>
            Logout
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard icon={<ClipboardIcon />} label="Total Applications" value={total} />
        <StatCard icon={<ClockIcon />} label="Pending Review" value={pending} />
        <StatCard icon={<CheckCircleIcon />} label="Approved" value={approved} />
        <StatCard icon={<PawIcon />} label="Rejected" value={rejected} />
      </div>

      {loading ? (
        <div className="applications-list">
          {[1, 2].map((n) => (
            <div key={n} className="skeleton-card" style={{ height: '100px' }}>
              <div className="skeleton-box" style={{ height: '20px', width: '45%', marginBottom: '0.6rem' }} />
              <div className="skeleton-box" style={{ height: '16px', width: '75%' }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : (
        <>
          {recentActivity.length > 0 && (
            <section className="dashboard-section">
              <h2 className="dashboard-section-title">Recent Activity</h2>
              <div className="activity-feed">
                {recentActivity.map((item) => (
                  <div key={item.id} className="activity-item">
                    <span>{item.text}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                      {formatRelativeTime(item.date)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
          <section className="dashboard-section">
            <h2 className="dashboard-section-title">My Applications</h2>
            {applications.length === 0 ? (
              <div className="empty-state">
                <PawIcon size={40} />
                <h3 style={{ marginTop: '0.5rem' }}>No applications yet</h3>
                <p>Browse available pets and submit your first adoption or foster request.</p>
                <Link to="/animals" className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }}>
                  Explore Pets <ArrowRightIcon size={14} />
                </Link>
              </div>
            ) : (
              <div className="applications-list">
                {applications.map((app) => {
                  const animal = app.animal;
                  const imgUrl = animal ? getImageUrl(animal.image) : '';
                  return (
                    <div key={app._id} className="application-card">
                      {imgUrl ? (
                        <img src={imgUrl} alt={animal?.name || 'Pet'} className="application-thumb" />
                      ) : (
                        <div className="application-thumb" aria-hidden="true">
                          <PawIcon size={28} />
                        </div>
                      )}

                      <div className="application-body">
                        <div className="application-header">
                          <div>
                            <h3>
                              {animal ? (
                                <Link to={`/animals/${animal._id}`}>{animal.name}</Link>
                              ) : (
                                'Animal Removed'
                              )}
                            </h3>
                            <span className="collar-tag tag-marigold" style={{ marginRight: '0.5rem' }}>
                              {app.applicationType}
                            </span>
                            <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                              Submitted {new Date(app.createdAt).toLocaleDateString('en-IN')}
                            </span>
                          </div>
                          <StatusBadge status={app.status} />
                        </div>

                        <p style={{ color: 'var(--ink-soft)', fontSize: '0.92rem' }}>
                          <strong>Reason:</strong> {app.reason}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* My Visits Section */}
          <section className="dashboard-section">
            <h2 className="dashboard-section-title">My Visits</h2>
            {visits.length === 0 ? (
              <div className="empty-state">
                <ClockIcon size={40} />
                <h3 style={{ marginTop: '0.5rem' }}>No shelter visits scheduled</h3>
                <p>Open any available pet&apos;s page and click &ldquo;Schedule a Visit&rdquo; to meet them in person.</p>
              </div>
            ) : (
              <div className="applications-list">
                {visits.map((visit) => {
                  const animal = visit.animal;
                  const imgUrl = animal ? getImageUrl(animal.image) : '';
                  const canCancel = ['Pending', 'Approved'].includes(visit.status);
                  return (
                    <div key={visit._id} className="application-card">
                      {imgUrl ? (
                        <img src={imgUrl} alt={animal?.name || 'Pet'} className="application-thumb" />
                      ) : (
                        <div className="application-thumb" aria-hidden="true">
                          <PawIcon size={28} />
                        </div>
                      )}

                      <div className="application-body">
                        <div className="application-header">
                          <div>
                            <h3>
                              {animal ? (
                                <Link to={`/animals/${animal._id}`}>{animal.name}</Link>
                              ) : (
                                'Animal'
                              )}
                            </h3>
                            <p style={{ fontSize: '0.88rem', color: 'var(--ink-soft)' }}>
                              <strong>When:</strong> {formatISTDateTime(visit.visitDate)} IST
                              {visit.shelter?.name ? ` • ${visit.shelter.name}` : ''}
                            </p>
                          </div>
                          <StatusBadge status={visit.status} />
                        </div>

                        {visit.message && (
                          <p style={{ color: 'var(--ink-soft)', fontSize: '0.9rem', marginBottom: '0.65rem' }}>
                            <strong>Note:</strong> {visit.message}
                          </p>
                        )}

                        {canCancel && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setCancelTarget(visit)}
                          >
                            Cancel Visit
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <ConfirmModal
        isOpen={Boolean(cancelTarget)}
        title="Cancel Visit"
        message={`Are you sure you want to cancel your scheduled visit for ${cancelTarget?.animal?.name || 'this pet'}?`}
        confirmLabel="Cancel Visit"
        loading={cancelling}
        onConfirm={handleConfirmCancelVisit}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
