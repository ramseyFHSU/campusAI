import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, SearchX, Trophy, X } from 'lucide-react';
import api from '../api/axios';
import useApi from '../hooks/useApi';
import useDebounce from '../hooks/useDebounce';
import usePageTitle from '../hooks/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { AUDIENCES, CATEGORIES } from '../constants';
import { plural, titleCase } from '../utils/format';
import ToolCard from '../components/tools/ToolCard';
import PageHero from '../components/common/PageHero';
import Alert from '../components/common/Alert';
import Loader from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';

const PAGE_SIZE = 12;

export default function Tools() {
  usePageTitle('AI Tools');
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [audience, setAudience] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebounce(q.trim());

  // Filter options come from the tools that exist, so every option returns results.
  const categoryList = useApi(() => api.get('/tools/categories'), []);
  const categories = categoryList.data?.length ? categoryList.data : CATEGORIES;

  const { data, loading, error, reload } = useApi(
    () => api.get('/tools', { params: { page, limit: PAGE_SIZE, q: search || undefined, category: category || undefined, audience: audience || undefined } }),
    [search, category, audience, page],
    'We could not load the tools.',
  );

  const items = data?.items || [];
  const total = data?.total ?? 0;
  const filtered = Boolean(search || category || audience);

  // Any change to a filter starts again from the first page.
  const change = (setter) => (value) => {
    setPage(1);
    setter(value);
  };
  const clearFilters = () => {
    setQ('');
    setCategory('');
    setAudience('');
    setPage(1);
  };

  const featured = !filtered && page === 1 ? items[0] : null;

  return (
    <>
      <PageHero
        badge="AI tools directory"
        title={
          <>
            Explore <span className="accent">AI Tools</span>
          </>
        }
        intro="Reviewed AI tools for learning, research, teaching, design and more."
        image="/images/hero-tools.webp"
        imageSize={[1400, 494]}
        priority
      >
        {user ? (
          <Link to="/contribute" className="btn-primary">
            <Plus size={18} aria-hidden="true" /> Submit a tool
          </Link>
        ) : (
          <Link to="/signin" state={{ from: { pathname: '/contribute' } }} className="btn-outline">
            Sign in to submit a tool
          </Link>
        )}
      </PageHero>

      <section className="page-wrap pb-8" aria-labelledby="directory-heading">
        <h2 id="directory-heading" className="sr-only">
          Tool directory
        </h2>

        <form role="search" aria-label="Filter tools" className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_230px_230px_auto]" onSubmit={(event) => event.preventDefault()}>
          <div className="relative md:col-span-2 lg:col-span-1">
            <label htmlFor="tool-search" className="sr-only">
              Search tools
            </label>
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} aria-hidden="true" />
            <input
              id="tool-search"
              type="search"
              className="input pl-12"
              placeholder="Search by name, keyword or use"
              value={q}
              onChange={(event) => change(setQ)(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="tool-category" className="sr-only">
              Category
            </label>
            <select id="tool-category" className="input" value={category} onChange={(event) => change(setCategory)(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((value) => (
                <option key={value} value={value}>
                  {titleCase(value)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tool-audience" className="sr-only">
              Who it is for
            </label>
            <select id="tool-audience" className="input" value={audience} onChange={(event) => change(setAudience)(event.target.value)}>
              <option value="">All users</option>
              {AUDIENCES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <button type="button" className="btn-outline md:col-span-2 lg:col-span-1" onClick={clearFilters} disabled={!filtered && !q}>
            <X size={18} aria-hidden="true" /> Clear filters
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Popular categories">
          <span className="mr-1 text-sm font-bold">Popular:</span>
          {categories.slice(0, 6).map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={category === value}
              onClick={() => change(setCategory)(category === value ? '' : value)}
              className={`min-h-[36px] rounded-full border px-4 text-sm font-bold capitalize transition ${
                category === value ? 'border-ink bg-ink text-white' : 'border-slate-300 bg-white text-slate-800 hover:border-ink'
              }`}
            >
              {value}
            </button>
          ))}
        </div>

        <p className="mt-6 text-sm font-semibold text-slate-700" role="status">
          {error || (loading && !items.length) ? '' : loading ? 'Updating results…' : `${plural(total, 'tool')}${filtered ? ' match your filters' : ' in the directory'}`}
        </p>

        {featured && (
          <div className="soft-card mt-4 flex flex-wrap items-center justify-between gap-5 border-amber-200 bg-amber-50/60 p-5">
            <div className="flex min-w-0 items-center gap-5">
              <div className="gold-icon h-14 w-14">
                <Trophy size={24} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold uppercase tracking-wide text-amber-900">Newest addition</p>
                <h3 className="card-title text-xl">{featured.name}</h3>
                <p className="line-clamp-2 max-w-3xl text-sm leading-6 text-slate-700">{featured.description}</p>
              </div>
            </div>
            <Link to={`/tools/${featured._id}`} className="btn-primary">
              View details <span className="sr-only">for {featured.name}</span>
            </Link>
          </div>
        )}

        {error ? (
          <Alert type="error" className="mt-6">
            {error}{' '}
            <button type="button" className="link" onClick={reload}>
              Try again
            </button>
          </Alert>
        ) : loading && !items.length ? (
          <Loader label="Loading tools" />
        ) : items.length ? (
          <div className={`mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${loading ? 'opacity-60' : ''}`}>
            {items.map((tool) => (
              <ToolCard key={tool._id} tool={tool} />
            ))}
          </div>
        ) : filtered ? (
          <EmptyState icon={SearchX} title="No tools match your filters" message="Try a different keyword, or clear the filters to see everything." className="mt-6">
            <button type="button" className="btn-primary" onClick={clearFilters}>
              Clear filters
            </button>
          </EmptyState>
        ) : (
          <EmptyState icon={Trophy} title="No tools have been approved yet" message="Submitted tools appear here once an admin has reviewed them." className="mt-6">
            {user && (
              <Link to="/contribute" className="btn-primary">
                Submit the first tool
              </Link>
            )}
          </EmptyState>
        )}

        <Pagination page={data?.page || page} pages={data?.pages} onChange={setPage} label="Tool pages" />
      </section>
    </>
  );
}
