import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Footer from '../components/Footer';
import GoogleSignInButton from '../components/GoogleSignInButton';
import {
  getGoogleAuthUrl,
  loginUser,
  saveAuthSession,
} from '../services/authService';
import { getApiErrorMessage } from '../services/api';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const redirectPath = location.state?.from?.pathname || '/dashboard';
  const oauthError = searchParams.get('error') || '';

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email.trim() || !formData.password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await loginUser({
        email: formData.email.trim(),
        password: formData.password,
      });

      const accessToken =
        res?.accessToken || res?.token || res?.data?.accessToken || res?.data?.token;
      const refreshToken = res?.refreshToken || res?.data?.refreshToken;
      const user = res?.user || res?.data?.user || {
        name: res?.name || formData.email.split('@')[0],
        email: formData.email.trim(),
      };

      if (!accessToken) {
        setError('Login succeeded but no authentication token was returned.');
        return;
      }

      saveAuthSession({ accessToken, refreshToken, user });
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    window.location.href = getGoogleAuthUrl();
  };

  const displayError = error || oauthError;

  return (
    <div className="min-vh-100 d-flex flex-column">
      <div className="auth-wrapper flex-grow-1 d-flex align-items-center justify-content-center p-3 py-5">
        <div className="card auth-card w-100" style={{ maxWidth: '440px' }}>
          <div className="card-body p-4 p-md-5">
            <div className="text-center mb-4">
              <div
                className="d-inline-flex align-items-center justify-content-center rounded-circle bg-teal text-white mb-3"
                style={{ width: '52px', height: '52px' }}
              >
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </div>
              <h1 className="h4 fw-bold text-dark mb-1">NEET Mock Portal</h1>
              <p className="text-muted small mb-0">
                Sign in to access mock tests, practice mode &amp; analytics
              </p>
            </div>

            {displayError && (
              <div className="alert alert-danger py-2 small" role="alert">
                {displayError}
              </div>
            )}

            <GoogleSignInButton onClick={handleGoogleSignIn} />

            <div className="d-flex align-items-center my-3">
              <hr className="flex-grow-1" />
              <span className="px-2 small text-muted">or login with email</span>
              <hr className="flex-grow-1" />
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="loginEmail" className="form-label fw-semibold small">
                  Email Address
                </label>
                <input
                  id="loginEmail"
                  type="email"
                  name="email"
                  className="form-control"
                  placeholder="student@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-2">
                <label htmlFor="loginPassword" className="form-label fw-semibold small">
                  Password
                </label>
                <div className="input-group">
                  <input
                    id="loginPassword"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    className="form-control"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div className="d-flex justify-content-end mb-4">
                <Link
                  to="/forgot-password"
                  className="small text-teal text-decoration-none fw-medium"
                >
                  Forgot Password?
                </Link>
              </div>

              <button
                type="submit"
                className="btn btn-teal w-100 py-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    />
                    Signing in...
                  </>
                ) : (
                  'Login'
                )}
              </button>
            </form>

            <hr className="my-4" />

            <p className="text-center small text-muted mb-0">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="text-teal fw-semibold text-decoration-none">
                Create Account
              </Link>
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default LoginPage;
