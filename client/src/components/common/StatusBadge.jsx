import { CheckCircle2, Clock3, XCircle } from 'lucide-react';

const variants = {
  approved: { className: 'badge-approved', Icon: CheckCircle2 },
  pending: { className: 'badge-pending', Icon: Clock3 },
  rejected: { className: 'badge-rejected', Icon: XCircle },
};

/** Review status, shown with an icon as well as colour. */
export default function StatusBadge({ status }) {
  const { className, Icon } = variants[status] || { className: 'badge-neutral', Icon: null };
  return (
    <span className={className}>
      {Icon && <Icon size={14} aria-hidden="true" />}
      {status}
    </span>
  );
}
