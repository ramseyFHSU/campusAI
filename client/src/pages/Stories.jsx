import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Plus, Search, SearchX } from 'lucide-react';
import api from '../api/axios';
import useApi from '../hooks/useApi';
import useDebounce from '../hooks/useDebounce';
import usePageTitle from '../hooks/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { formatDate, plural } from '../utils/format';
import StoryCard, { StoryMedia } from '../components/stories/StoryCard';
import { Badge } from '../components/brand/Brand';
import PageHero from '../components/common/PageHero';
import Alert from '../components/common/Alert';
import Loader from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';

const PAGE_SIZE = 9;

export default function Stories() {
  usePageTitle('Community Stories');
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebounce(q.trim());

  const { data, loading, error, reload } = useApi(
    () => api.get('/stories', { params: { page, limit: PAGE_SIZE, q: search || undefined } }),
    [search, page],
    'We could not load the stories.',
  );

  const items = data?.items || [];
  const total = data?.total ?? 0;

  // The newest story is shown large at the top of the first, unfiltered page.
  const featured = !search && page === 1 ? items[0] : null;
  const rest = featured ? items.slice(1) : items;

  const shareLink = user ? (
    <Link to="/stories/new" className="btn-primary">
      <Plus size={18} aria-hidden="true" /> Share your story
    </Link>
  ) : (
    <Link to="/signin" state={{ from: { pathname: '/stories/new' } }} className="btn-outline">
      Sign in to share your story
    </Link>
  );

  return (
    <>
      <PageHero
        badge="Community stories"
        title="Community Stories"
        intro="Real experiences from students, educators and staff using AI to learn, teach and get work done."
        image="/images/hero-stories.webp"
        imageSize={[1400, 763]}
        priority
      >
        {shareLink}
      </PageHero>

      <section className="page-wrap pb-8" aria-labelledby="stories-heading">
        <h2 id="stories-heading" className="sr-only">
          All stories
        </h2>

        <form role="search" aria-label="Search stories" className="relative max-w-xl" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor="story-search" className="sr-only">
            Search stories
          </label>
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} aria-hidden="true" />
          <input
            id="story-search"
            type="search"
            className="input pl-12"
            placeholder="Search stories"
            value={q}
            onChange={(event) => {
              setPage(1);
              setQ(event.target.value);
            }}
          />
        </form>

        <p className="mt-4 text-sm font-semibold text-slate-700" role="status">
          {error || (loading && !items.length) ? '' : loading ? 'Updating results…' : `${plural(total, 'story', 'stories')}${search ? ` matching “${search}”` : ''}`}
        </p>

        {error ? (
          <Alert type="error" className="mt-6">
            {error}{' '}
            <button type="button" className="link" onClick={reload}>
              Try again
            </button>
          </Alert>
        ) : loading && !items.length ? (
          <Loader label="Loading stories" />
        ) : items.length ? (
          <div className={loading ? 'opacity-60' : ''}>
            {featured && (
              <article className="soft-card relative mt-4 grid overflow-hidden transition focus-within:border-amber-400 hover:border-amber-300 hover:shadow-lg md:grid-cols-[1.1fr_1fr]">
                <StoryMedia story={featured} className="h-56 md:h-full md:min-h-[260px]" />
                <div className="flex flex-col justify-center p-6 md:p-8">
                  <div>
                    <Badge>Latest story</Badge>
                  </div>
                  <h3 className="mt-4 text-2xl font-extrabold leading-tight tracking-[-0.02em] md:text-3xl">
                    <Link to={`/stories/${featured._id}`} className="after:absolute after:inset-0 hover:underline">
                      {featured.title}
                    </Link>
                  </h3>
                  <p className="mt-3 line-clamp-3 leading-7 text-slate-700">{featured.content}</p>
                  <p className="mt-4 text-sm font-semibold text-slate-600">
                    By {featured.createdBy?.name || 'a former member'} · <time dateTime={featured.createdAt}>{formatDate(featured.createdAt)}</time>
                  </p>
                </div>
              </article>
            )}
            {rest.length > 0 && (
              <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((story) => (
                  <StoryCard key={story._id} story={story} />
                ))}
              </div>
            )}
          </div>
        ) : search ? (
          <EmptyState icon={SearchX} title="No stories match your search" message="Try a different word or clear the search." className="mt-6">
            <button type="button" className="btn-primary" onClick={() => setQ('')}>
              Clear search
            </button>
          </EmptyState>
        ) : (
          <EmptyState icon={BookOpen} title="No stories yet" message="When members share how they use AI, their stories appear here." className="mt-6">
            {shareLink}
          </EmptyState>
        )}

        <Pagination page={data?.page || page} pages={data?.pages} onChange={setPage} label="Story pages" />
      </section>
    </>
  );
}
