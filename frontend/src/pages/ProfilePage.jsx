import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { validateIndianPhone } from '../utils/validation';
import Loader from '../components/Loader';

export default function ProfilePage() {
  const { updateStoredUser, getDashboardPath, user, showToast } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: '',
    phone: '',
    address: '',
    bio: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let ignore = false;
    apiRequest('/api/profile')
      .then((data) => {
        if (!ignore) {
          setFormData({
            name: data.name || '',
            email: data.email || '',
            role: data.role || '',
            phone: data.phone || '',
            address: data.address || '',
            bio: data.bio || '',
          });
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.name.trim()) {
      setError('Name cannot be empty.');
      return;
    }

    if (formData.phone.trim()) {
      const phoneCheck = validateIndianPhone(formData.phone);
      if (!phoneCheck.valid) {
        setError(phoneCheck.message);
        return;
      }
    }

    setSaving(true);
    try {
      const data = await apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: formData.name,
          phone: formData.phone,
          address: formData.address,
          bio: formData.bio,
        }),
      });

      updateStoredUser({ name: data.user.name });
      setSuccess('Profile updated successfully!');
      showToast('Profile saved!', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader text="Loading profile..." />;

  return (
    <div className="container">
      <div className="form-card form-card-wide">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ marginBottom: '1rem' }}
          onClick={() => navigate(getDashboardPath(user?.role))}
        >
          ← Back to Dashboard
        </button>

        <h1 style={{ marginBottom: '0.35rem' }}>
          My <span className="highlight-word">Profile</span>
        </h1>
        <p style={{ color: 'var(--ink-soft)', marginBottom: '1.5rem' }}>
          Keep your contact information up to date.
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                Email (Read-Only)
              </label>
              <input
                id="email"
                type="email"
                className="form-control"
                value={formData.email}
                disabled
              />
            </div>

            <div className="form-group">
              <label htmlFor="role" className="form-label">
                Role (Read-Only)
              </label>
              <input
                id="role"
                type="text"
                className="form-control"
                value={formData.role}
                disabled
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name" className="form-label">
                Name *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                className="form-control"
                placeholder="e.g. Ananya Sharma or Happy Paws Rescue"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone" className="form-label">
                Phone Number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                className="form-control"
                placeholder="e.g. +91 98765 43210"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="address" className="form-label">
              Address
            </label>
            <input
              id="address"
              name="address"
              type="text"
              className="form-control"
              placeholder="House no., Area, City, PIN code"
              value={formData.address}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="bio" className="form-label">
              Bio
            </label>
            <textarea
              id="bio"
              name="bio"
              className="form-control"
              placeholder="Tell others a little about yourself or your shelter..."
              value={formData.bio}
              onChange={handleChange}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
