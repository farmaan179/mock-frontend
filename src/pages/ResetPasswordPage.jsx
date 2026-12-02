import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { resetPassword } from '../services/authService';
import { getApiErrorMessage } from '../services/api';

function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password || !confirmPassword) {
      setStatus({ type: 'danger', message: 'Please fill in both password fields.' });
      return;
    }
    if (password.length < 6) {
      setStatus({
        type: 'danger',
        message: 'New password must be at least 6 characters long.',
      });
      return;
    }
    if (password !== confirmPassword) {
      setStatus({ type: 'danger', message: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    setStatus({ type: '', message: '' });

    try {
      const res = await resetPassword(token, { password, confirmPassword });
      setStatus({
        type: 'success',
        message:
          res?.message ||
          'Password reset successful! Redirecting you to login...',
      });
      setTimeout(() => navigate('/login', { replace: true }), 1600);
    } catch (err) {
      setStatus({
        type: 'danger',
        message: getApiErrorMessage(err, 'Invalid or expired reset token.'),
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
            <h1 className="h4 fw-bold text-dark mb-1">Reset Password</h1>
            <p className="text-muted small mb-0">
              Set a new password for your NEET Mock Portal account
            </p>
          </div>

          {status.message && (
            <div className={`alert alert-${status.type} py-2 small`} role="alert">
              {status.message}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="newPassword" className="form-label fw-semibold small">
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                className="form-control"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="mb-4">
              <label htmlFor="confirmPassword" className="form-label fw-semibold small">
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                className="form-control"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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
                  Updating Password...
                </>
              ) : (
                'Reset Password'
              )}
            </button>
          </form>

          <hr className="my-4" />

          <p className="text-center small text-muted mb-0">
            <Link to="/login" className="text-teal fw-semibold text-decoration-none">
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default ResetPasswordPage;

