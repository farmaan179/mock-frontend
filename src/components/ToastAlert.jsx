import { useEffect } from 'react';

function ToastAlert({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => {
      onClose();
    }, toast.duration || 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const variantClass =
    toast.type === 'error'
      ? 'text-bg-danger'
      : toast.type === 'warning'
      ? 'text-bg-warning'
      : 'text-bg-success';

  return (
    <div className="toast-stack">
      <div
        className={`toast show align-items-center ${variantClass} border-0 shadow`}
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
      >
        <div className="d-flex">
          <div className="toast-body fw-medium">{toast.message}</div>
          <button
            type="button"
            className={`btn-close ${
              toast.type === 'warning' ? '' : 'btn-close-white'
            } me-2 m-auto`}
            aria-label="Close"
            onClick={onClose}
          />
        </div>
      </div>
    </div>
  );
}

export default ToastAlert;

