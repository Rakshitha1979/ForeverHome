import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { validateIndianPhone } from '../utils/validation';
import Loader from '../components/Loader';
import { ArrowRightIcon } from '../components/Icons';

export default function ApplyPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast, refreshUnreadCount } = useAuth();

  const [animal, setAnimal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    applicationType: 'Adoption',
    reason: '',
    contactNumber: '',
    address: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let ignore = false;
    Promise.all([apiRequest(`/api/animals/${id}`), apiRequest('/api/profile')])
      .then(([animalData, profileData]) => {
        if (ignore) return;
        setAnimal(animalData);
        setFormData((prev) => ({
          ...prev,
          contactNumber: profileData.phone || '',
          address: profileData.address || '',
        }));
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
  }, [id]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (
      !formData.applicationType ||
      !formData.reason.trim() ||
      !formData.contactNumber.trim() ||
      !formData.address.trim()
    ) {
      setError('Please complete all fields before submitting.');
      return;
    }

    const phoneCheck = validateIndianPhone(formData.contactNumber);
    if (!phoneCheck.valid) {
      setError(phoneCheck.message);
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          animalId: id,
          ...formData,
        }),
      });
      showToast('Application submitted! You can track it on your dashboard.', 'success');
      refreshUnreadCount();
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader text="Preparing application form..." />;

  if (!animal) {
    return (
      <div className="container" style={{ padding: '3rem 1.25rem' }}>
        <div className="alert alert-error">{error || 'Animal not found.'}</div>
        <Link to="/animals" className="btn btn-ghost btn-sm">
          ← Back to Explore Pets
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="form-card form-card-wide">
        <Link to={`/animals/${id}`} className="btn btn-ghost btn-sm" style={{ marginBottom: '1rem' }}>
          ← Back to {animal.name}
        </Link>
        <h1 style={{ marginBottom: '0.35rem' }}>
          Apply for <span className="highlight-word">{animal.name}</span>
        </h1>
        <p style={{ color: 'var(--ink-soft)', marginBottom: '1.25rem' }}>
          {animal.species} • {animal.breed || 'Unknown'} • {animal.location}
        </p>

        {/* Animated Step Indicator */}
        {(() => {
          const detailsFilled = Boolean(
            formData.contactNumber.trim() && formData.address.trim() && formData.reason.trim()
          );
          return (
            <div className="apply-steps" aria-label="Application progress">
              <div className="apply-step-pill done">1. Pet Selected</div>
              <div className={`apply-step-pill ${detailsFilled ? 'done' : 'active'}`}>
                2. Your Details
              </div>
              <div className={`apply-step-pill ${detailsFilled ? 'active' : ''}`}>
                3. Submit Request
              </div>
            </div>
          );
        })()}

        {animal.status !== 'Available' && (
          <div className="alert alert-error">
            This pet is currently {animal.status} and is no longer accepting applications.
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="applicationType" className="form-label">
              Application Type *
            </label>
            <select
              id="applicationType"
              name="applicationType"
              className="form-control"
              value={formData.applicationType}
              onChange={handleChange}
              disabled={animal.status !== 'Available'}
            >
              <option value="Adoption">Adoption (Permanent Forever Home)</option>
              <option value="Foster">Foster Care (Temporary Safe Home)</option>
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="contactNumber" className="form-label">
                Contact Phone Number *
              </label>
              <input
                id="contactNumber"
                name="contactNumber"
                type="tel"
                className="form-control"
                placeholder="e.g. +91 98765 43210"
                value={formData.contactNumber}
                onChange={handleChange}
                disabled={animal.status !== 'Available'}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="address" className="form-label">
                Home Address *
              </label>
              <input
                id="address"
                name="address"
                type="text"
                className="form-control"
                placeholder="House no., Area, City, PIN code"
                value={formData.address}
                onChange={handleChange}
                disabled={animal.status !== 'Available'}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reason" className="form-label">
              Why would you like to adopt or foster {animal.name}? *
            </label>
            <textarea
              id="reason"
              name="reason"
              className="form-control"
              placeholder="Tell the shelter about your home, daily routine, and experience with pets..."
              value={formData.reason}
              onChange={handleChange}
              disabled={animal.status !== 'Available'}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={submitting || animal.status !== 'Available'}
          >
            {submitting ? 'Submitting Application...' : 'Submit Application'}{' '}
            <ArrowRightIcon size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
