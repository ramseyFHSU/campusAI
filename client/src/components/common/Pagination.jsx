import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pages, onChange, label = 'Pagination' }) {
  if (!pages || pages <= 1) return null;
  return (
    <nav className="mt-8 flex items-center justify-center gap-3" aria-label={label}>
      <button type="button" className="btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={16} aria-hidden="true" /> Previous
      </button>
      <span className="px-2 text-sm font-bold text-slate-700" aria-current="page">
        Page {page} of {pages}
      </span>
      <button type="button" className="btn-outline btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
