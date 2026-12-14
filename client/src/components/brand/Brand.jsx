import { GraduationCap } from 'lucide-react';

export function BrandLogo({ className = '' }) {
  return (
    <span className={`flex items-center gap-3 ${className}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-gold text-ink shadow-sm">
        <GraduationCap size={22} strokeWidth={2.5} aria-hidden="true" />
      </span>
      <span className="whitespace-nowrap text-2xl font-extrabold tracking-[-0.04em]">
        Campus <span className="accent">AI</span>
      </span>
    </span>
  );
}

export function Badge({ children }) {
  return <span className="pill">{children}</span>;
}
