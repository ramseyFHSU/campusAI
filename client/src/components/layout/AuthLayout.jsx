import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { BrandLogo } from '../brand/Brand';
import Footer from './Footer';

/** Shared frame for the sign-in and sign-up pages: intro on the left, form card on the right. */
export default function AuthLayout({ intro, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <header className="border-b border-slate-200">
        <div className="page-wrap flex h-[72px] items-center justify-between gap-4">
          <Link to="/" aria-label="Campus AI home" className="rounded-lg">
            <BrandLogo />
          </Link>
          <Link to="/" className="btn-ghost">
            <Home size={18} aria-hidden="true" />
            <span className="hidden sm:inline">Back to home</span>
            <span className="sm:hidden">Home</span>
          </Link>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="page-wrap grid flex-1 items-center gap-10 py-8 md:py-12 lg:grid-cols-[1fr_.85fr]">
        <section className="order-2 lg:order-1">{intro}</section>
        <section className="soft-card order-1 mx-auto w-full max-w-[520px] p-6 sm:p-10 lg:order-2">{children}</section>
      </main>
      <Footer />
    </div>
  );
}
