import { useAuth } from '../context/AuthContext';
import { CheckCircleIcon, BellIcon } from './Icons';

export default function Toast() {
  const { toast, clearToast } = useAuth();
  if (!toast) return null;

  const renderIcon = () => {
    if (toast.type === 'success') return <CheckCircleIcon size={18} />;
    if (toast.type === 'error') {
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" x2="12" y1="8" y2="12" />
          <line x1="12" x2="12.01" y1="16" y2="16" />
        </svg>
      );
    }
    return <BellIcon size={18} />;
  };

  return (
    <div className={`toast toast-${toast.type || 'info'}`} role="status">
      {renderIcon()}
      <span>{toast.message}</span>
      <button
        type="button"
        className="toast-close"
        aria-label="Close notification"
        onClick={clearToast}
      >
        ×
      </button>
    </div>
  );
}
