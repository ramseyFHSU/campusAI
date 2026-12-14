import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import usePageTitle from '../hooks/usePageTitle';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <section className="page-narrow py-16 text-center">
      <div className="soft-icon mx-auto h-16 w-16">
        <Compass size={28} aria-hidden="true" />
      </div>
      <p className="mt-6 text-sm font-extrabold uppercase tracking-wide text-amber-800">Error 404</p>
      <h1 className="page-title mt-2">We can't find that page</h1>
      <p className="lead mx-auto mt-4 max-w-xl">The link may be out of date, or the page may have been removed.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">
          Go to the home page
        </Link>
        <Link to="/tools" className="btn-outline">
          Browse AI tools
        </Link>
      </div>
    </section>
  );
}
