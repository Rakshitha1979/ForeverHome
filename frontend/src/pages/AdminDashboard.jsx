import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, getImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import AnimalCard from '../components/AnimalCard';
import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import ConfirmModal from '../components/ConfirmModal';
import {
  UsersIcon,
  HeartHomeIcon,
  PawIcon,
  CheckCircleIcon,
  ClockIcon,
  ClipboardIcon,
} from '../components/Icons';

export default function AdminDashboard() {
  const { logout, showToast } = useAuth();
  const [activeTab, setActiveTab] = useState('users');

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [animals, setAnimals] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [animalSearch, setAnimalSearch] = useState('');
  const [animalStatusFilter, setAnimalStatusFilter] = useState('All');
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('All');

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, usersData, animalsData, appsData] = await Promise.all([
        apiRequest('/api/admin/dashboard'),
        apiRequest('/api/admin/users'),
        apiRequest('/api/admin/animals'),
        apiRequest('/api/admin/applications'),
      ]);
      setStats(statsData);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setAnimals(Array.isArray(animalsData) ? animalsData : []);
      setApplications(Array.isArray(appsData) ? appsData : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      if (confirmTarget.type === 'user') {
        await apiRequest(`/api/admin/users/${confirmTarget.item._id}`, { method: 'DELETE' });
        showToast(`User "${confirmTarget.item.name}" deleted.`, 'success');
      } else {
        await apiRequest(`/api/admin/animals/${confirmTarget.item._id}`, { method: 'DELETE' });
        showToast(`Animal "${confirmTarget.item.name}" deleted.`, 'success');
      }
      setConfirmTarget(null);
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesRole = userRoleFilter === 'All' || u.role === userRoleFilter;
      const q = userSearch.trim().toLowerCase();
      const matchesSearch =
        !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  }, [users, userSearch, userRoleFilter]);

  const filteredAnimals = useMemo(() => {
    return animals.filter((a) => {
      const matchesStatus = animalStatusFilter === 'All' || a.status === animalStatusFilter;
      const q = animalSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        a.name.toLowerCase().includes(q) ||
        (a.breed || '').toLowerCase().includes(q) ||
        (a.shelter?.name || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [animals, animalSearch, animalStatusFilter]);

  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      const matchesStatus = appStatusFilter === 'All' || app.status === appStatusFilter;
      const q = appSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (app.animal?.name || '').toLowerCase().includes(q) ||
        (app.applicant?.name || '').toLowerCase().includes(q) ||
        (app.applicant?.email || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [applications, appSearch, appStatusFilter]);

  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      <div className="dashboard-banner rangoli-bg">
        <div>
          <h1>
            Admin <span className="highlight-word">Control Center</span>
          </h1>
          <p style={{ color: 'var(--ink-soft)' }}>
            Monitor platform metrics, manage users, listings, and applications.
          </p>
        </div>
        <div className="dashboard-actions">
          <Link to="/profile" className="btn btn-outline btn-sm">
            Profile
          </Link>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => logout()}>
            Logout
          </button>
        </div>
      </div>

      {loading ? (
        <Loader text="Loading platform data..." />
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : (
        <>
          {stats && (
            <div className="stats-grid">
              <StatCard icon={<UsersIcon />} label="Total Users" value={stats.users.total} />
              <StatCard icon={<UsersIcon />} label="Applicants" value={stats.users.applicants} />
              <StatCard icon={<HeartHomeIcon />} label="Shelters" value={stats.users.shelters} />
              <StatCard icon={<PawIcon />} label="Total Animals" value={stats.animals.total} />
              <StatCard icon={<CheckCircleIcon />} label="Available Pets" value={stats.animals.available} />
              <StatCard icon={<HeartHomeIcon />} label="Adopted" value={stats.animals.adopted} />
              <StatCard icon={<ClipboardIcon />} label="Fostered" value={stats.animals.fostered} />
              <StatCard icon={<ClockIcon />} label="Pending Apps" value={stats.applications.pending} />
            </div>
          )}

          <div className="tabs-bar">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              Users ({users.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'animals' ? 'active' : ''}`}
              onClick={() => setActiveTab('animals')}
            >
              Animals ({animals.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'applications' ? 'active' : ''}`}
              onClick={() => setActiveTab('applications')}
            >
              Applications ({applications.length})
            </button>
          </div>

          {activeTab === 'users' && (
            <section className="dashboard-section">
              <div
                className="filter-inputs-row"
                style={{ gridTemplateColumns: '2fr 1fr', marginBottom: '1.25rem' }}
              >
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search users by name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
                <select
                  className="form-control"
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                >
                  <option value="All">All Roles</option>
                  <option value="applicant">Applicant</option>
                  <option value="shelter">Shelter</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
                          No matching users found.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u._id}>
                          <td>
                            <strong>{u.name}</strong>
                          </td>
                          <td>{u.email}</td>
                          <td style={{ textTransform: 'capitalize' }}>{u.role}</td>
                          <td>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                          <td>
                            {u.role === 'admin' ? (
                              <span className="collar-tag tag-forest">Protected</span>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => setConfirmTarget({ type: 'user', item: u })}
                              >
                                Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'animals' && (
            <section className="dashboard-section">
              <div
                className="filter-inputs-row"
                style={{ gridTemplateColumns: '2fr 1fr', marginBottom: '1.25rem' }}
              >
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search by pet name, breed, or shelter..."
                  value={animalSearch}
                  onChange={(e) => setAnimalSearch(e.target.value)}
                />
                <select
                  className="form-control"
                  value={animalStatusFilter}
                  onChange={(e) => setAnimalStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Available">Available</option>
                  <option value="Adopted">Adopted</option>
                  <option value="Fostered">Fostered</option>
                </select>
              </div>

              {filteredAnimals.length === 0 ? (
                <div className="empty-state">
                  <p>No matching animals found.</p>
                </div>
              ) : (
                <div className="cards-grid">
                  {filteredAnimals.map((animal) => (
                    <AnimalCard
                      key={animal._id}
                      animal={animal}
                      footerActions={
                        <>
                          <Link to={`/animals/${animal._id}`} className="btn btn-ghost btn-sm">
                            View
                          </Link>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setConfirmTarget({ type: 'animal', item: animal })}
                          >
                            Delete
                          </button>
                        </>
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'applications' && (
            <section className="dashboard-section">
              <div
                className="filter-inputs-row"
                style={{ gridTemplateColumns: '2fr 1fr', marginBottom: '1.25rem' }}
              >
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search by pet name or applicant..."
                  value={appSearch}
                  onChange={(e) => setAppSearch(e.target.value)}
                />
                <select
                  className="form-control"
                  value={appStatusFilter}
                  onChange={(e) => setAppStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              {filteredApps.length === 0 ? (
                <div className="empty-state">
                  <p>No matching applications found.</p>
                </div>
              ) : (
                <div className="applications-list">
                  {filteredApps.map((app) => {
                    const imgUrl = app.animal ? getImageUrl(app.animal.image) : '';
                    return (
                      <div key={app._id} className="application-card">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={app.animal?.name || 'Pet'}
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
                                {app.animal?.name || 'Animal'} — {app.applicationType}
                              </h3>
                              <p style={{ fontSize: '0.88rem', color: 'var(--ink-soft)' }}>
                                Applicant: <strong>{app.applicant?.name || 'Unknown'}</strong> (
                                {app.applicant?.email}) • Shelter:{' '}
                                {app.animal?.shelter?.name || 'N/A'}
                              </p>
                            </div>
                            <StatusBadge status={app.status} />
                          </div>
                          <p style={{ fontSize: '0.9rem', color: 'var(--ink-soft)' }}>
                            <strong>Reason:</strong> {app.reason}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}

      <ConfirmModal
        isOpen={Boolean(confirmTarget)}
        title={confirmTarget?.type === 'user' ? 'Delete User' : 'Delete Animal'}
        message={
          confirmTarget?.type === 'user'
            ? `Delete user "${confirmTarget?.item?.name}"? All their associated animals and applications will be permanently removed.`
            : `Delete animal "${confirmTarget?.item?.name}"? All related applications will also be removed.`
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
