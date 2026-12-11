import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { validateEmail } from '../utils/validation';
import {
  ArrowRightIcon,
  CheckCircleIcon,
  EyeIcon,
  HeartHomeIcon,
  PawIcon,
} from '../components/Icons';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'applicant',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailSuggestion, setEmailSuggestion] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'email') {
      setEmailError('');
      setEmailSuggestion('');
    }
  };

  const checkEmailField = (val) => {
    const res = validateEmail(val);
    if (!res.valid) {
      setEmailError(res.message);
      setEmailSuggestion(res.suggestion || '');
      return false;
    }
    setEmailError('');
    setEmailSuggestion('');
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.name.trim() || !formData.email.trim() || !formData.password) {
      setError('Please fill in all required fields.');
      checkEmailField(formData.email);
      return;
    }

    if (!checkEmailField(formData.email)) {
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      setSuccess(data.message || 'Account created! Redirecting to login...');
      showToast('Registration successful! Please log in.', 'success');
      setTimeout(() => navigate('/login'), 1000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="auth-split">
        <div
          className="auth-left"
          style={{ backgroundImage: 'url(/images/auth-bg.jpg)' }}
        >
          <div className="auth-left-content">
            <h2>Every pet deserves a forever home.</h2>
            <p style={{ color: '#dce8e3' }}>
              Whether you are opening your home or running a local rescue, we&apos;re glad you are here.
            </p>
            <ul className="auth-benefits">
              <li>
                <CheckCircleIcon size={17} />
                <span>Free for adopters, fosters, and animal shelters</span>
              </li>
              <li>
                <CheckCircleIcon size={17} />
                <span>Upload pet photos and manage listings easily</span>
              </li>
              <li>
                <CheckCircleIcon size={17} />
                <span>One central place for every adoption request</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="auth-right">
          <h1 style={{ fontSize: '2rem', marginBottom: '0.35rem' }}>
            Join <span className="highlight-word">Forever Home</span>
          </h1>
          <p style={{ color: 'var(--ink-soft)', marginBottom: '1.35rem' }}>
            Choose your account type to get started.
          </p>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleSubmit} noValidate>
            {/* Visual Role Selector Cards */}
            <div className="role-cards-grid" role="group" aria-label="Account role">
              <button
                type="button"
                className={`role-card-btn ${formData.role === 'applicant' ? 'selected' : ''}`}
                onClick={() => setFormData((prev) => ({ ...prev, role: 'applicant' }))}
              >
                <PawIcon size={18} />
                <strong>Adopter / Foster Volunteer</strong>
                <span>Browse pets &amp; submit applications</span>
              </button>

              <button
                type="button"
                className={`role-card-btn ${formData.role === 'shelter' ? 'selected' : ''}`}
                onClick={() => setFormData((prev) => ({ ...prev, role: 'shelter' }))}
              >
                <HeartHomeIcon size={18} />
                <strong>Animal Shelter</strong>
                <span>List pets &amp; review applications</span>
              </button>
            </div>

            <div className="float-field">
              <input
                id="reg-name"
                name="name"
                type="text"
                className="float-input"
                placeholder=" "
                value={formData.name}
                onChange={handleChange}
                required
              />
              <label htmlFor="reg-name" className="float-label">
                Full Name (e.g. Ananya Sharma or Happy Paws Rescue)
              </label>
            </div>

            <div className="float-field">
              <input
                id="reg-email"
                name="email"
                type="email"
                className="float-input"
                placeholder=" "
                value={formData.email}
                onChange={handleChange}
                onBlur={() => formData.email && checkEmailField(formData.email)}
                required
              />
              <label htmlFor="reg-email" className="float-label">
                Email Address
              </label>
            </div>
            {emailError && (
              <div className="alert alert-error" style={{ marginTop: '-0.65rem', marginBottom: '1rem' }}>
                <span>{emailError}</span>
                {emailSuggestion && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ marginLeft: '0.6rem', padding: '0.2rem 0.65rem' }}
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, email: emailSuggestion }));
                      setEmailError('');
                      setEmailSuggestion('');
                    }}
                  >
                    Use {emailSuggestion}
                  </button>
                )}
              </div>
            )}

            <div className="float-field">
              <input
                id="reg-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="float-input"
                placeholder=" "
                value={formData.password}
                onChange={handleChange}
                required
              />
              <label htmlFor="reg-password" className="float-label">
                Password (min 6 characters)
              </label>
              <button
                type="button"
                className="password-toggle-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                <EyeIcon open={showPassword} />
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              {submitting ? 'Creating Account...' : 'Get Started'} <ArrowRightIcon size={16} />
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '1.25rem', color: 'var(--ink-soft)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--terracotta)', fontWeight: 700 }}>
              Log in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
