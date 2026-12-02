import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAttemptHistory } from '../services/testService';
import { getApiErrorMessage } from '../services/api';
import { formatTime } from '../utils/neetHelpers';

function AttemptHistoryModal({ show, onClose }) {
  const navigate = useNavigate();
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!show) return;
    let active = true;

    const loadHistory = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getAttemptHistory();
        const list = Array.isArray(res)
          ? res
          : res?.attempts || res?.history || res?.data || [];
        if (active) setAttempts(list);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Unable to load attempt history.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadHistory();
    return () => {
      active = false;
    };
  }, [show]);

  if (!show) return null;

  const handleOpenAttempt = (attempt) => {
    const attemptId = attempt._id || attempt.id || attempt.attemptId;
    const testId =
      attempt.testId?._id ||
      attempt.testId ||
      attempt.test?._id ||
      attempt.test?.id;
    const mode = attempt.mode || 'test';
    const isSubmitted =
      attempt.status === 'submitted' ||
      attempt.status === 'completed' ||
      attempt.isSubmitted === true;

    onClose();
    if (isSubmitted && attemptId) {
      navigate(`/result/${attemptId}`);
    } else if (testId) {
      navigate(`/exam/${testId}?mode=${mode}&attemptId=${attemptId || ''}`);
    }
  };

  return (
    <div
      className="modal d-block react-modal-backdrop"
      tabIndex="-1"
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content border-0 shadow-lg rounded-4">
          <div className="modal-header border-bottom px-4 py-3">
            <div>
              <h5 className="modal-title fw-bold mb-0">My Attempts &amp; History</h5>
              <small className="text-muted">
                Review past mock test scores or resume unfinished tests
              </small>
            </div>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={onClose}
            />
          </div>

          <div className="modal-body p-4">
            {loading && (
              <div className="text-center py-5">
                <div className="spinner-border text-teal" role="status" />
                <p className="text-muted small mt-2 mb-0">Loading attempts...</p>
              </div>
            )}

            {!loading && error && (
              <div className="alert alert-danger small mb-0">{error}</div>
            )}

            {!loading && !error && attempts.length === 0 && (
              <div className="text-center py-5 text-muted">
                <p className="mb-1 fw-semibold">No test attempts yet</p>
                <small>
                  Pick any mock test from the dashboard to start practicing!
                </small>
              </div>
            )}

            {!loading && !error && attempts.length > 0 && (
              <div className="list-group list-group-flush">
                {attempts.map((attempt) => {
                  const id = attempt._id || attempt.id || attempt.attemptId;
                  const title =
                    attempt.testTitle ||
                    attempt.test?.title ||
                    attempt.testId?.title ||
                    'NEET Mock Test';
                  const isSubmitted =
                    attempt.status === 'submitted' ||
                    attempt.status === 'completed' ||
                    attempt.isSubmitted === true;
                  const dateText = attempt.updatedAt || attempt.createdAt
                    ? new Date(attempt.updatedAt || attempt.createdAt).toLocaleString()
                    : '';

                  return (
                    <div
                      key={id}
                      className="list-group-item px-0 py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3"
                    >
                      <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                          <span className="fw-bold text-dark">{title}</span>
                          <span
                            className={`badge ${
                              attempt.mode === 'practice'
                                ? 'bg-teal-soft'
                                : 'bg-success-subtle text-success'
                            }`}
                          >
                            {attempt.mode === 'practice'
                              ? 'Practice Mode'
                              : 'Test Mode'}
                          </span>
                          <span
                            className={`badge ${
                              isSubmitted
                                ? 'bg-secondary-subtle text-dark'
                                : 'bg-warning-subtle text-warning-emphasis'
                            }`}
                          >
                            {isSubmitted ? 'Completed' : 'In Progress'}
                          </span>
                        </div>
                        <div className="small text-muted">
                          {isSubmitted && attempt.score !== undefined && (
                            <span className="me-3 fw-semibold text-dark">
                              Score: {attempt.score}
                            </span>
                          )}
                          {!isSubmitted && attempt.timeLeft !== undefined && (
                            <span className="me-3">
                              Time Left: {formatTime(attempt.timeLeft)}
                            </span>
                          )}
                          {dateText && <span>{dateText}</span>}
                        </div>
                      </div>

                      <button
                        type="button"
                        className={`btn btn-sm ${
                          isSubmitted ? 'btn-teal' : 'btn-neet-green'
                        }`}
                        onClick={() => handleOpenAttempt(attempt)}
                      >
                        {isSubmitted ? 'View Result' : 'Resume Test'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AttemptHistoryModal;

