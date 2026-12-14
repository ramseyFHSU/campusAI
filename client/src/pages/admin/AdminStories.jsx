import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import useApi from '../../hooks/useApi';
import useDebounce from '../../hooks/useDebounce';
import usePageTitle from '../../hooks/usePageTitle';
import { apiError } from '../../utils/errors';
import { formatDate, plural } from '../../utils/format';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import Pagination from '../../components/common/Pagination';

export default function AdminStories() {
  usePageTitle('Moderate stories');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [flash, setFlash] = useState('');
  const [actionError, setActionError] = useState('');
  const search = useDebounce(q.trim());

  const { data, loading, error, reload } = useApi(() => api.get('/stories', { params: { page, limit: 20, q: search || undefined } }), [search, page], 'We could not load the stories.');
  const items = data?.items || [];

  const remove = async (story) => {
    if (!window.confirm(`Delete “${story.title}” and its comments? This cannot be undone.`)) return;
    setActionError('');
    setFlash('');
    try {
      await api.delete(`/stories/${story._id}`);
      setFlash(`“${story.title}” was deleted.`);
      reload();
    } catch (ex) {
      setActionError(apiError(ex, 'The story could not be deleted.'));
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Stories</h1>
          <p className="mt-2 max-w-2xl text-slate-600">Stories are published as soon as they are posted. Open a story to read it and remove individual comments, or delete the whole story here.</p>
        </div>
        <div className="relative w-full max-w-sm">
          <label htmlFor="admin-story-search" className="sr-only">
            Search stories
          </label>
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} aria-hidden="true" />
          <input
            id="admin-story-search"
            type="search"
            className="input pl-11"
            placeholder="Search stories"
            value={q}
            onChange={(event) => {
              setPage(1);
              setQ(event.target.value);
            }}
          />
        </div>
      </div>

      {flash && (
        <Alert type="success" className="mt-5" onDismiss={() => setFlash('')}>
          {flash}
        </Alert>
      )}
      {actionError && (
        <Alert type="error" className="mt-5">
          {actionError}
        </Alert>
      )}

      <div className="soft-card mt-5 overflow-hidden">
        {loading && !data ? (
          <Loader className="px-5" label="Loading stories" />
        ) : error ? (
          <Alert type="error" className="m-5">
            {error}{' '}
            <button type="button" className="link" onClick={reload}>
              Try again
            </button>
          </Alert>
        ) : items.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Story</th>
                  <th scope="col">Author</th>
                  <th scope="col">Published</th>
                  <th scope="col">Media</th>
                  <th scope="col">Comments</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((story) => (
                  <tr key={story._id}>
                    <td className="max-w-[360px]">
                      <p className="font-bold">{story.title}</p>
                      <p className="line-clamp-1 text-slate-600">{story.content}</p>
                    </td>
                    <td>{story.createdBy?.name || 'Former member'}</td>
                    <td className="whitespace-nowrap text-slate-600">{formatDate(story.createdAt)}</td>
                    <td className="capitalize">{story.mediaType === 'none' ? 'None' : story.mediaType}</td>
                    <td>{story.commentCount}</td>
                    <td>
                      <div className="flex justify-end gap-2">
                        <Link to={`/stories/${story._id}`} className="btn-outline btn-sm">
                          Open <span className="sr-only">{story.title}</span>
                        </Link>
                        <button type="button" className="btn-danger btn-sm" onClick={() => remove(story)}>
                          <Trash2 size={15} aria-hidden="true" /> Delete <span className="sr-only">{story.title}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-6 text-slate-600">{search ? 'No stories match your search.' : 'No stories have been shared yet.'}</p>
        )}
      </div>

      {data && (
        <p className="mt-3 text-sm text-slate-600" role="status">
          {plural(data.total, 'story', 'stories')}
        </p>
      )}
      <Pagination page={data?.page || page} pages={data?.pages} onChange={setPage} label="Story pages" />
    </>
  );
}
