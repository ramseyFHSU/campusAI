import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const styles = {
  error: { box: 'border-red-200 bg-red-50 text-red-900', Icon: AlertCircle },
  success: { box: 'border-green-200 bg-green-50 text-green-900', Icon: CheckCircle2 },
  info: { box: 'border-amber-200 bg-amber-50 text-slate-900', Icon: Info },
};

/**
 * Feedback message. Errors interrupt screen readers (role="alert");
 * success and info are announced politely (role="status").
 */
export default function Alert({ type = 'info', title, children, onDismiss, className = '' }) {
  const { box, Icon } = styles[type] || styles.info;
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-xl border p-4 ${box} ${className}`}>
      <Icon size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 leading-6">
        {title && <p className="font-bold">{title}</p>}
        <div>{children}</div>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="-m-1 rounded-lg p-1 hover:bg-black/5" aria-label="Dismiss message">
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
