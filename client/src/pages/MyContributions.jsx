import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock3, Grid2X2, Mail, Plus, Trash2 } from 'lucide-react';
import api from '../api/axios';
import useApi from '../hooks/useApi';
import usePageTitle from '../hooks/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../utils/errors';
import { formatDate } from '../utils/format';
import Alert from '../components/common/Alert';
import Avatar from '../components/common/Avatar';
import Loader from '../components/common/Loader';
import StatusBadge from '../components/common/StatusBadge';

function Stat({ Icon, title, value, sub }) {
  return (
    <div className="soft-card flex items-center gap-4 p-5">
      <div className="gold-icon h-14 w-14">
        <Icon size={24} aria-hidden="true" />
      </div>
      <div>
        <p className="text-sm font-bold text-slate-700">{title}</p>
        <p className="text-3xl font-extrabold leading-tight">{value}</p>
        <p className="text-sm text-slate-600">{sub}</p>
      </div>
    </div>
  );
}

const TABS = [
  ['tools', 'My tools'],
  ['stories', 'My stories'],
];

export default function MyContributions() {
  usePageTitle('My dashboard');
  const { user } = useAuth();
  const location = useLocation();
  const [tab, setTab] = useState('tools');
  const [flash, setFlash] = useState(location.state?.flash || '');
  const [actionError, setActionError] = useState('');

  const tools = useApi(() => api.get('/tools/mine/list'), [], 'We could not load your tools.');
  const stories = useApi(() => api.get('/stories/mine/list'), [], 'We could not load your stories.');

  const toolItems = tools.data || [];
  const storyItems = stories.data || [];
  const pending = toolItems.filter((tool) => tool.status === 'pending').length;
  const approved = toolItems.filter((tool) => tool.status === 'approved').length;

  const remove = async (url, question, done, reload) => {
    if (!window.confirm(question)) return;
    setActionError('');
    setFlash('');
    try {
      await api.delete(url);
      setFlash(done);
      reload();
    } catch (error) {
      setActionError(apiError(error, 'That could not be deleted. Please try again.'));
    }
  };

  const active = tab === 'tools' ? tools : stories;

  // Tabs follow the standard keyboard pattern: arrow keys move between them.
  const switchTabWithArrows = (event) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const next = tab === 'tools' ? 'stories' : 'tools';
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  return (
    <section className="page-wrap py-8 md:py-10">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h1 className="page-title">My dashboard</h1>
          <p className="lead mt-2">Welcome back, {user?.name || 'member'}. Here is where your contributions stand.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/contribute" className="btn-primary">
            <Plus size={18} aria-hidden="true" /> Submit a tool
          </Link>
          <Link to="/stories/new" className="btn-outline">
            <BookOpen size={18} aria-hidden="true" /> Share a story
          </Link>
        </div>
      </div>

      {flash && (
        <Alert type="success" className="mt-6" onDismiss={() => setFlash('')}>
          {flash}
        </Alert>
      )}
      {actionError && (
        <Alert type="error" className="mt-6">
          {actionError}
        </Alert>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat Icon={Grid2X2} title="Tools submitted" value={toolItems.length} sub="All time" />
        <Stat Icon={CheckCircle2} title="Approved" value={approved} sub="Listed in the directory" />
        <Stat Icon={Clock3} title="Waiting for review" value={pending} sub="An admin will decide" />
        <Stat Icon={BookOpen} title="Stories" value={storyItems.length} sub="Published" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="soft-card min-w-0 p-5">
          <h2 className="section-title">My submissions</h2>

          <div className="mt-4 flex gap-6 border-b border-slate-200" role="tablist" aria-label="My submissions">
            {TABS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={tab === id}
                aria-controls="submissions-panel"
                tabIndex={tab === id ? 0 : -1}
                onClick={() => setTab(id)}
                onKeyDown={switchTabWithArrows}
                className={`-mb-px min-h-[44px] border-b-[3px] px-1 font-bold ${tab === id ? 'border-gold text-ink' : 'border-transparent text-slate-600 hover:text-ink'}`}
              >
                {label} ({id === 'tools' ? toolItems.length : storyItems.length})
              </button>
            ))}
          </div>

          <div id="submissions-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-3">
            {active.loading ? (
              <Loader />
            ) : active.error ? (
              <Alert type="error">
                {active.error}{' '}
                <button type="button" className="link" onClick={active.reload}>
                  Try again
                </button>
              </Alert>
            ) : tab === 'tools' ? (
              toolItems.length ? (
                <ul className="divide-y divide-slate-200">
                  {toolItems.map((tool) => (
                    <li key={tool._id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
                      <div className="min-w-0 flex-1 basis-64">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold">{tool.name}</p>
                          <StatusBadge status={tool.status} />
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600">{tool.description}</p>
                        <p className="mt-1 text-sm text-slate-600">
                          <span className="capitalize">{tool.category}</span> · Updated {formatDate(tool.updatedAt)}
                        </p>
                        {tool.status === 'rejected' && tool.adminNotes && (
                          <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm leading-6 text-red-900">
                            <span className="font-bold">Reviewer notes:</span> {tool.adminNotes}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Link to={`/tools/${tool._id}`} className="btn-outline btn-sm">
                          View <span className="sr-only">{tool.name}</span>
                        </Link>
                        {tool.status === 'pending' && (
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            onClick={() => remove(`/tools/${tool._id}`, `Withdraw “${tool.name}” from review? This deletes the submission.`, 'Submission withdrawn.', tools.reload)}
                          >
                            Withdraw <span className="sr-only">{tool.name}</span>
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-center text-slate-600">
                  You have not submitted any tools yet.{' '}
                  <Link to="/contribute" className="link">
                    Submit your first tool
                  </Link>
                </p>
              )
            ) : storyItems.length ? (
              <ul className="divide-y divide-slate-200">
                {storyItems.map((story) => (
                  <li key={story._id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
                    <div className="min-w-0 flex-1 basis-64">
                      <p className="font-bold">{story.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600">{story.content}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        Published {formatDate(story.createdAt)}
                        {story.mediaType !== 'none' && <> · Includes {story.mediaType === 'image' ? 'an image' : 'a video'}</>}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/stories/${story._id}`} className="btn-outline btn-sm">
                        View <span className="sr-only">{story.title}</span>
                      </Link>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        onClick={() => remove(`/stories/${story._id}`, `Delete “${story.title}” and its comments? This cannot be undone.`, 'Story deleted.', stories.reload)}
                      >
                        <Trash2 size={15} aria-hidden="true" /> Delete <span className="sr-only">{story.title}</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-8 text-center text-slate-600">
                You have not shared any stories yet.{' '}
                <Link to="/stories/new" className="link">
                  Share your first story
                </Link>
              </p>
            )}
          </div>
        </div>

        <aside className="space-y-4" aria-label="Your account">
          <div className="soft-card p-5 text-center">
            <Avatar user={user} className="mx-auto h-20 w-20 text-3xl" />
            <h2 className="mt-3 break-words text-xl font-bold">{user?.name || 'Member'}</h2>
            <p className="break-all text-sm text-slate-600">{user?.email}</p>
            <Link to="/profile" className="btn-outline mt-4 w-full">
              Edit profile
            </Link>
          </div>
          <div className="soft-card p-5">
            <h2 className="font-bold">Need help?</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">Questions about a review decision or your account? Send us a message.</p>
            <Link to="/contact" className="btn-soft btn-sm mt-3 w-full">
              <Mail size={16} aria-hidden="true" /> Contact support
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
