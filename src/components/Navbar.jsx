import { Link, useNavigate } from 'react-router-dom';
import { getCurrentUser, logoutUser } from '../services/authService';

function Navbar({ onOpenHistory }) {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const displayName = user?.name || user?.fullName || user?.email || 'Student';

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login', { replace: true });
  };

  return (
    <nav className="navbar navbar-expand-lg bg-white border-bottom sticky-top shadow-sm">
      <div className="container gap-2 flex-wrap">
        <Link
          to="/dashboard"
          className="navbar-brand d-flex align-items-center gap-2 fw-bold text-teal mb-0"
        >
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-circle bg-teal text-white flex-shrink-0"
            style={{ width: '36px', height: '36px' }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </span>
          <span>NEET Mock Portal</span>
        </Link>

        <div className="d-flex align-items-center gap-2 flex-wrap ms-md-auto">
          <div className="d-flex align-items-center gap-2 bg-light px-2 px-sm-3 py-1 rounded-pill border">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="rounded-circle flex-shrink-0"
                style={{ width: '26px', height: '26px', objectFit: 'cover' }}
              />
            ) : (
              <span
                className="rounded-circle bg-teal-soft fw-bold d-inline-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: '26px', height: '26px', fontSize: '0.8rem' }}
              >
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
            <span
              className="small fw-semibold text-dark text-truncate"
              style={{ maxWidth: '140px' }}
            >
              {displayName}
            </span>
          </div>

          {onOpenHistory && (
            <button
              type="button"
              className="btn btn-outline-teal btn-sm"
              onClick={onOpenHistory}
            >
              My Attempts / History
            </button>
          )}

          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

