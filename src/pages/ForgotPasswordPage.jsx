import { useState } from 'react';
import { Link } from 'react-router-dom';
import { forgotPassword } from '../services/authService';
import { getApiErrorMessage } from '../services/api';

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '', devResetUrl: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setStatus({ type: 'danger', message: 'Please enter your registered email.', devResetUrl: '' });
      return;
    }

    setLoading(true);
    setStatus({ type: '', message: '', devResetUrl: '' });

    try {
      const res = await forgotPassword({ email: email.trim() });
      setStatus({
        type: 'success',
        message:
          res?.message ||
          'Password reset link has been sent to your email address.',
        devResetUrl: res?.devResetUrl || '',
      });
    } catch (err) {
      setStatus({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to send password reset email.'),
        devResetUrl: '',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper d-flex align-items-center justify-content-center p-3">
      <div className="card auth-card w-100" style={{ maxWidth: '440px' }}>
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <h1 className="h4 fw-bold text-dark mb-1">Forgot Password</h1>
            <p className="text-muted small mb-0">
              Enter your email to receive a password reset link
            </p>
          </div>

          {status.message && (
            <div className={`alert alert-${status.type} py-2 small`} role="alert">
              <div>{status.message}</div>
              {status.devResetUrl && (
                <div className="mt-2 pt-2 border-top text-break">
                  <strong>Dev Reset Link:</strong>{' '}
                  <a href={status.devResetUrl} className="alert-link">
                    {status.devResetUrl}
                  </a>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-4">
              <label htmlFor="forgotEmail" className="form-label fw-semibold small">
                Registered Email Address
              </label>
              <input
                id="forgotEmail"
                type="email"
                className="form-control"
                placeholder="student@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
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
                  Sending Reset Link...
                </>
              ) : (
                'Send Reset Link'
              )}
            </button>
          </form>

          <hr className="my-4" />

          <p className="text-center small text-muted mb-0">
            Remembered your password?{' '}
            <Link to="/login" className="text-teal fw-semibold text-decoration-none">
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;

