import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Footer from '../components/Footer';
import GoogleSignInButton from '../components/GoogleSignInButton';
import {
  getGoogleAuthUrl,
  saveAuthSession,
  signupUser,
} from '../services/authService';
import { getApiErrorMessage } from '../services/api';

function SignupPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.password) {
      setError('All fields are required.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await signupUser({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      const accessToken =
        res?.accessToken || res?.token || res?.data?.accessToken || res?.data?.token;
      const refreshToken = res?.refreshToken || res?.data?.refreshToken;
      const user = res?.user || res?.data?.user || {
        name: formData.name.trim(),
        email: formData.email.trim(),
      };

      if (accessToken) {
        saveAuthSession({ accessToken, refreshToken, user });
        navigate('/dashboard', { replace: true });
        return;
      }

      setSuccess(
        res?.message || 'Account created successfully! Redirecting to login...'
      );
      setTimeout(() => navigate('/login'), 1400);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to create account.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    window.location.href = getGoogleAuthUrl();
  };

  return (
    <div className="min-vh-100 d-flex flex-column">
      <div className="auth-wrapper flex-grow-1 d-flex align-items-center justify-content-center p-3 py-5">
        <div className="card auth-card w-100" style={{ maxWidth: '450px' }}>
          <div className="card-body p-4 p-md-5">
            <div className="text-center mb-4">
              <h1 className="h4 fw-bold text-dark mb-1">Create Your Account</h1>
              <p className="text-muted small mb-0">
                Start practicing NEET full-syllabus &amp; chapter-wise mock tests
              </p>
            </div>

            {error && (
              <div className="alert alert-danger py-2 small" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div className="alert alert-success py-2 small" role="alert">
                {success}
              </div>
            )}

            <GoogleSignInButton onClick={handleGoogleSignIn} />

            <div className="d-flex align-items-center my-3">
              <hr className="flex-grow-1" />
              <span className="px-2 small text-muted">or sign up with email</span>
              <hr className="flex-grow-1" />
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="signupName" className="form-label fw-semibold small">
                  Full Name
                </label>
                <input
                  id="signupName"
                  type="text"
                  name="name"
                  className="form-control"
                  placeholder="Aarav Sharma"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="signupEmail" className="form-label fw-semibold small">
                  Email Address
                </label>
                <input
                  id="signupEmail"
                  type="email"
                  name="email"
                  className="form-control"
                  placeholder="student@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-4">
                <label htmlFor="signupPassword" className="form-label fw-semibold small">
                  Password
                </label>
                <div className="input-group">
                  <input
                    id="signupPassword"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    className="form-control"
                    placeholder="Minimum 6 characters"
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
                    Creating account...
                  </>
                ) : (
                  'Sign Up'
                )}
              </button>
            </form>

            <hr className="my-4" />

            <p className="text-center small text-muted mb-0">
              Already registered?{' '}
              <Link to="/login" className="text-teal fw-semibold text-decoration-none">
                Login here
              </Link>
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default SignupPage;
