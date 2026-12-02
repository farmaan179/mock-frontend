import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  clearAuthSession,
  fetchCurrentUser,
  saveAuthSession,
} from '../services/authService';
import { getApiErrorMessage } from '../services/api';

function OAuthSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const finalizeOAuth = async () => {
      const accessToken = searchParams.get('accessToken');
      const refreshToken = searchParams.get('refreshToken');
      const errorParam = searchParams.get('error');

      if (errorParam) {
        if (active) setError(errorParam);
        return;
      }

      try {
        if (accessToken || refreshToken) {
          saveAuthSession({ accessToken, refreshToken });
        }

        const res = await fetchCurrentUser();
        const user = res?.user || res?.data?.user;

        if (!user) {
          throw new Error('Could not retrieve authenticated user profile.');
        }

        saveAuthSession({ accessToken, refreshToken, user });
        if (active) {
          navigate('/dashboard', { replace: true });
        }
      } catch (err) {
        clearAuthSession();
        if (active) {
          setError(
            getApiErrorMessage(err, 'Google Sign-In failed. Please try again.')
          );
        }
      }
    };

    finalizeOAuth();
    return () => {
      active = false;
    };
  }, [searchParams, navigate]);

  return (
    <div className="auth-wrapper min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="card auth-card w-100" style={{ maxWidth: '440px' }}>
        <div className="card-body p-4 p-md-5 text-center">
          {error ? (
            <>
              <div className="alert alert-danger small mb-4" role="alert">
                {error}
              </div>
              <Link to="/login" className="btn btn-teal w-100">
                Back to Login
              </Link>
            </>
          ) : (
            <>
              <div className="spinner-border text-teal mb-3" role="status" />
              <h1 className="h5 fw-bold text-dark mb-1">
                Completing Google Sign-In...
              </h1>
              <p className="text-muted small mb-0">
                Redirecting you to your NEET Mock Portal dashboard
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default OAuthSuccessPage;
