import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, getImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatRelativeTime, getISTGreeting } from '../utils/timeAgo';
import StatCard from '../components/StatCard';
import AnimalCard from '../components/AnimalCard';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import {
  PawIcon,
  HeartHomeIcon,
  ClipboardIcon,
  ClockIcon,
  PhoneIcon,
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

export default function ShelterDashboard() {
  const { user, logout, showToast, refreshUnreadCount } = useAuth();
  const [animals, setAnimals] = useState([]);
  const [applications, setApplications] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingAppId, setUpdatingAppId] = useState(null);
  const [updatingVisitId, setUpdatingVisitId] = useState(null);
  const [rejectVisitTarget, setRejectVisitTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [animalsData, appsData, visitsData] = await Promise.all([
        apiRequest('/api/animals/my-animals'),
        apiRequest('/api/applications/shelter-applications'),
        apiRequest('/api/visits/shelter-visits'),
      ]);
      setAnimals(Array.isArray(animalsData) ? animalsData : []);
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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/animals/${deleteTarget._id}`, { method: 'DELETE' });
      showToast(`${deleteTarget.name} has been removed.`, 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleReviewApplication = async (appId, newStatus) => {
    setUpdatingAppId(appId);
    try {
      await apiRequest(`/api/applications/${appId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      showToast(`Application ${newStatus.toLowerCase()}!`, 'success');
      refreshUnreadCount();
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdatingAppId(null);
    }
  };

  const handleVisitStatus = async (visitId, newStatus) => {
    setUpdatingVisitId(visitId);
    try {
      await apiRequest(`/api/visits/${visitId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      showToast(`Visit ${newStatus.toLowerCase()}!`, 'success');
      setRejectVisitTarget(null);
      refreshUnreadCount();
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdatingVisitId(null);
    }
  };

  const availableCount = animals.filter((a) => a.status === 'Available').length;
  const pendingCount = applications.filter((a) => a.status === 'Pending').length;

  const recentActivity = [
    ...applications.map((a) => ({
      id: `app-${a._id}`,
      text: `${a.applicationType} request from ${a.applicant?.name || 'Applicant'} for ${a.animal?.name || 'Pet'} (${a.status})`,
      date: a.updatedAt || a.createdAt,
    })),
    ...visits.map((v) => ({
      id: `visit-${v._id}`,
      text: `Visit request from ${v.applicant?.name || 'Applicant'} for ${v.animal?.name || 'Pet'} (${v.status})`,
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
            {getISTGreeting()}, <span className="highlight-word">{user?.name}</span>
          </h1>
          <p style={{ color: 'var(--ink-soft)' }}>
            Manage your animal listings, applications, and shelter visit requests.
          </p>
        </div>
        <div className="dashboard-actions">
          <Link to="/add-animal" className="btn btn-primary btn-sm">
            + Add Animal
          </Link>
          <Link to="/profile" className="btn btn-outline btn-sm">
            Profile
          </Link>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => logout()}>
            Logout
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard icon={<PawIcon />} label="Total Animals" value={animals.length} />
        <StatCard icon={<HeartHomeIcon />} label="Available" value={availableCount} />
        <StatCard icon={<ClipboardIcon />} label="Total Applications" value={applications.length} />
        <StatCard icon={<ClockIcon />} label="Pending Review" value={pendingCount} />
      </div>

      {loading ? (
        <div className="cards-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton-card">
              <div className="skeleton-box" style={{ height: '210px', marginBottom: '0.85rem' }} />
              <div className="skeleton-box" style={{ height: '24px', width: '55%', marginBottom: '0.5rem' }} />
              <div className="skeleton-box" style={{ height: '16px', width: '80%' }} />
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
            <h2 className="dashboard-section-title">My Animal Listings</h2>
            {animals.length === 0 ? (
              <div className="empty-state">
                <PawIcon size={40} />
                <h3 style={{ marginTop: '0.5rem' }}>No animals listed yet</h3>
                <p>Add your first animal to start receiving adoption and foster applications.</p>
                <Link to="/add-animal" className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }}>
                  + Add Animal
                </Link>
              </div>
            ) : (
              <div className="cards-grid">
                {animals.map((animal) => (
                  <AnimalCard
                    key={animal._id}
                    animal={animal}
                    footerActions={
                      <>
                        <Link to={`/edit-animal/${animal._id}`} className="btn btn-ghost btn-sm">
                          Edit
                        </Link>
                        {animal.status === 'Available' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setDeleteTarget(animal)}
                          >
                            Delete
                          </button>
                        )}
                      </>
                    }
                  />
                ))}
              </div>
            )}
          </section>

          <section className="dashboard-section">
            <h2 className="dashboard-section-title">Applications for My Animals</h2>
            {applications.length === 0 ? (
              <div className="empty-state">
                <ClipboardIcon size={40} />
                <h3 style={{ marginTop: '0.5rem' }}>No applications received yet</h3>
                <p>When adopters or foster volunteers apply, their requests will appear here.</p>
              </div>
            ) : (
              <div className="applications-list">
                {applications.map((app) => {
                  const animal = app.animal;
                  const applicant = app.applicant;
                  const imgUrl = animal ? getImageUrl(animal.image) : '';

                  return (
                    <div key={app._id} className="application-card">
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={animal?.name || 'Pet'}
                          className="application-thumb"
                        />
                      ) : (
                        <div className="application-thumb" aria-hidden="true">
                          <PawIcon size={28} />
                        </div>
                      )}

                      <div className="application-body">
                        <div className="application-header">
                          <div>
                            <h3>
                              {animal?.name || 'Animal'} —{' '}
                              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                                {app.applicationType}
                              </span>
                            </h3>
                            <p style={{ fontSize: '0.88rem', color: 'var(--ink-soft)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                              <span>
                                Applicant: <strong>{applicant?.name}</strong> ({applicant?.email})
                              </span>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                <PhoneIcon size={14} /> {app.contactNumber}
                              </span>
                            </p>
                          </div>
                          <StatusBadge status={app.status} />
                        </div>

                        <p style={{ fontSize: '0.9rem', color: 'var(--ink-soft)', marginBottom: '0.35rem' }}>
                          <strong>Address:</strong> {app.address}
                        </p>
                        <p style={{ fontSize: '0.9rem', color: 'var(--ink-soft)', marginBottom: '0.85rem' }}>
                          <strong>Reason:</strong> {app.reason}
                        </p>

                        {app.status === 'Pending' && (
                          <div style={{ display: 'flex', gap: '0.6rem' }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={updatingAppId === app._id}
                              onClick={() => handleReviewApplication(app._id, 'Approved')}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={updatingAppId === app._id}
                              onClick={() => handleReviewApplication(app._id, 'Rejected')}
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Visit Requests Section */}
          <section className="dashboard-section">
            <h2 className="dashboard-section-title">Visit Requests</h2>
            {visits.length === 0 ? (
              <div className="empty-state">
                <ClockIcon size={40} />
                <h3 style={{ marginTop: '0.5rem' }}>No visit requests yet</h3>
                <p>When adopters schedule a shelter visit for one of your pets, it will appear here.</p>
              </div>
            ) : (
              <div className="applications-list">
                {visits.map((visit) => {
                  const animal = visit.animal;
                  const applicant = visit.applicant;
                  const imgUrl = animal ? getImageUrl(animal.image) : '';
                  const isPast = new Date(visit.visitDate).getTime() <= Date.now();

                  return (
                    <div key={visit._id} className="application-card">
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={animal?.name || 'Pet'}
                          className="application-thumb"
                        />
                      ) : (
                        <div className="application-thumb" aria-hidden="true">
                          <PawIcon size={28} />
                        </div>
                      )}

                      <div className="application-body">
                        <div className="application-header">
                          <div>
                            <h3>{animal?.name || 'Pet'} — Shelter Visit</h3>
                            <p style={{ fontSize: '0.88rem', color: 'var(--ink-soft)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                              <span>
                                Visitor: <strong>{applicant?.name}</strong> ({applicant?.email})
                              </span>
                              {applicant?.phone && (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                  <PhoneIcon size={14} /> {applicant.phone}
                                </span>
                              )}
                            </p>
                          </div>
                          <StatusBadge status={visit.status} />
                        </div>

                        <p style={{ fontSize: '0.9rem', color: 'var(--ink-soft)', marginBottom: '0.35rem' }}>
                          <strong>Requested Slot:</strong> {formatISTDateTime(visit.visitDate)} IST
                        </p>
                        {visit.message && (
                          <p style={{ fontSize: '0.9rem', color: 'var(--ink-soft)', marginBottom: '0.85rem' }}>
                            <strong>Message:</strong> {visit.message}
                          </p>
                        )}

                        {visit.status === 'Pending' && (
                          <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.5rem' }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={updatingVisitId === visit._id}
                              onClick={() => handleVisitStatus(visit._id, 'Approved')}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={updatingVisitId === visit._id}
                              onClick={() => setRejectVisitTarget(visit)}
                            >
                              Reject
                            </button>
                          </div>
                        )}

                        {visit.status === 'Approved' && isPast && (
                          <div style={{ marginTop: '0.5rem' }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={updatingVisitId === visit._id}
                              onClick={() => handleVisitStatus(visit._id, 'Completed')}
                            >
                              Mark Completed
                            </button>
                          </div>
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
        isOpen={Boolean(deleteTarget)}
        title="Delete Animal Listing"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All applications and visits for this pet will also be removed.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        isOpen={Boolean(rejectVisitTarget)}
        title="Reject Visit Request"
        message={`Reject the visit request from ${rejectVisitTarget?.applicant?.name || 'this applicant'} for ${rejectVisitTarget?.animal?.name || 'this pet'}?`}
        confirmLabel="Reject Visit"
        loading={updatingVisitId === rejectVisitTarget?._id}
        onConfirm={() => handleVisitStatus(rejectVisitTarget._id, 'Rejected')}
        onCancel={() => setRejectVisitTarget(null)}
      />
    </div>
  );
}
