/** Shown where a list has nothing in it. `children` holds an optional action. */
export default function EmptyState({ icon: Icon, title, message, children, className = '' }) {
  return (
    <div className={`card px-6 py-10 text-center ${className}`}>
      {Icon && (
        <div className="soft-icon mx-auto mb-4 h-14 w-14">
          <Icon size={24} aria-hidden="true" />
        </div>
      )}
      <h2 className="text-xl font-bold">{title}</h2>
      {message && <p className="mx-auto mt-2 max-w-md leading-7 text-slate-600">{message}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
