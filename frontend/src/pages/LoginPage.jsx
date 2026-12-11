import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { validateEmail } from '../utils/validation';
import { ArrowRightIcon, CheckCircleIcon, EyeIcon } from '../components/Icons';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailSuggestion, setEmailSuggestion] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, getDashboardPath, showToast } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from;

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

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      checkEmailField(email);
      return;
    }

    if (!checkEmailField(email)) {
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      login(data.token, data.user);
      showToast(`Welcome back, ${data.user.name}!`, 'success');

      if (redirectTo && data.user.role === 'applicant') {
        navigate(redirectTo, { replace: true });
      } else {
        navigate(getDashboardPath(data.user.role), { replace: true });
      }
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
              Sign in to continue your adoption journey or manage your shelter listings.
            </p>
            <ul className="auth-benefits">
              <li>
                <CheckCircleIcon size={17} />
                <span>Verified Indian shelters &amp; foster networks</span>
              </li>
              <li>
                <CheckCircleIcon size={17} />
                <span>Track your application status in real time</span>
              </li>
              <li>
                <CheckCircleIcon size={17} />
                <span>Direct contact with shelter coordinators</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="auth-right">
          <h1 style={{ fontSize: '2rem', marginBottom: '0.35rem' }}>
            Welcome <span className="highlight-word">Back</span>
          </h1>
          <p style={{ color: 'var(--ink-soft)', marginBottom: '1.5rem' }}>
            Log in to your Forever Home account.
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="float-field">
              <input
                id="login-email"
                type="email"
                className="float-input"
                placeholder=" "
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError('');
                  setEmailSuggestion('');
                }}
                onBlur={() => email && checkEmailField(email)}
                required
              />
              <label htmlFor="login-email" className="float-label">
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
                      setEmail(emailSuggestion);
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
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="float-input"
                placeholder=" "
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <label htmlFor="login-password" className="float-label">
                Password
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
              {submitting ? 'Logging in...' : 'Login'} <ArrowRightIcon size={16} />
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '1.35rem', color: 'var(--ink-soft)' }}>
            New to Forever Home?{' '}
            <Link to="/register" style={{ color: 'var(--terracotta)', fontWeight: 700 }}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
