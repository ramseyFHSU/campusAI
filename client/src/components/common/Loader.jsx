export default function Loader({ label = 'Loading', className = '' }) {
  return (
    <div role="status" className={`flex items-center gap-3 py-6 text-slate-600 ${className}`}>
      <span className="spinner" aria-hidden="true" />
      <span>{label}…</span>
    </div>
  );
}
