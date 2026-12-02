function ConfirmSubmitModal({
  show,
  totalQuestions,
  answeredCount,
  markedCount,
  submitting,
  onCancel,
  onConfirm,
}) {
  if (!show) return null;

  const unattemptedCount = Math.max(0, totalQuestions - answeredCount);

  return (
    <div
      className="modal d-block react-modal-backdrop"
      tabIndex="-1"
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg rounded-4">
          <div className="modal-header border-bottom px-4 py-3">
            <h5 className="modal-title fw-bold mb-0">Submit Mock Test?</h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              disabled={submitting}
              onClick={onCancel}
            />
          </div>

          <div className="modal-body p-4">
            <p className="text-muted small mb-3">
              Once submitted, your answers will be evaluated according to NEET marking (+4 / -1).
            </p>

            <div className="row g-2 text-center">
              <div className="col-4">
                <div className="p-2 rounded-3 bg-success-subtle text-success">
                  <div className="fs-5 fw-bold">{answeredCount}</div>
                  <div className="small">Answered</div>
                </div>
              </div>
              <div className="col-4">
                <div className="p-2 rounded-3 bg-light border text-secondary">
                  <div className="fs-5 fw-bold">{unattemptedCount}</div>
                  <div className="small">Unanswered</div>
                </div>
              </div>
              <div className="col-4">
                <div
                  className="p-2 rounded-3"
                  style={{ backgroundColor: '#f3e8ff', color: '#6f42c1' }}
                >
                  <div className="fs-5 fw-bold">{markedCount}</div>
                  <div className="small">Marked</div>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer border-top px-4 py-3">
            <button
              type="button"
              className="btn btn-light border"
              disabled={submitting}
              onClick={onCancel}
            >
              Continue Exam
            </button>
            <button
              type="button"
              className="btn btn-neet-green px-4"
              disabled={submitting}
              onClick={onConfirm}
            >
              {submitting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  />
                  Submitting...
                </>
              ) : (
                'Confirm Submit'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ConfirmSubmitModal;

