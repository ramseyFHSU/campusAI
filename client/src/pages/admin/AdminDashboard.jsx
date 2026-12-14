import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Box, Check, Clock3, Mail, Users, X } from 'lucide-react';
import api from '../../api/axios';
import useApi from '../../hooks/useApi';
import usePageTitle from '../../hooks/usePageTitle';
import { apiError } from '../../utils/errors';
import { formatDate } from '../../utils/format';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import { StoryMedia } from '../../components/stories/StoryCard';

function Stat({ Icon, label, value, to }) {
  return (
    <Link to={to} className="soft-card flex items-center gap-3 p-4 transition hover:border-amber-300 hover:shadow-md">
      <div className="gold-icon h-12 w-12">
        <Icon size={22} aria-hidden="true" />
      </div>
      <div>
        <p className="text-sm font-bold text-slate-700">{label}</p>
        <p className="text-3xl font-extrabold leading-tight">{value ?? '–'}</p>
      </div>
    </Link>
  );
}

function Panel({ title, count, to, linkLabel, children }) {
  return (
    <section className="soft-card min-w-0 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          {title}
          {count !== undefined && <span className="badge-pending">{count}</span>}
        </h2>
        <Link to={to} className="link text-sm">
          {linkLabel}
        </Link>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function AdminDashboard() {
  usePageTitle('Admin dashboard');
  const stats = useApi(() => api.get('/admin/stats'), [], 'We could not load the dashboard figures.');
  const pending = useApi(() => api.get('/tools/admin/all', { params: { status: 'pending' } }), []);
  const stories = useApi(() => api.get('/stories', { params: { limit: 4 } }), []);
  const users = useApi(() => api.get('/users', { params: { limit: 5 } }), []);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState('');

  const setStatus = async (tool, status) => {
    setActionError('');
    setBusyId(tool._id);
    try {
      await api.patch(`/tools/${tool._id}/status`, { status });
      pending.reload();
      stats.reload();
    } catch (error) {
      setActionError(apiError(error, `“${tool.name}” could not be updated.`));
    } finally {
      setBusyId('');
    }
  };

  const pendingTools = pending.data || [];
  const recentStories = stories.data?.items || [];
  const recentUsers = users.data?.items || [];

  return (
    <>
      <h1 className="page-title">Admin dashboard</h1>
      <p className="mt-2 text-slate-600">What needs your attention on CampusAI Hub.</p>

      {stats.error && (
        <Alert type="error" className="mt-6">
          {stats.error}{' '}
          <button type="button" className="link" onClick={stats.reload}>
            Try again
          </button>
        </Alert>
      )}
      {actionError && (
        <Alert type="error" className="mt-6">
          {actionError}
        </Alert>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat Icon={Clock3} label="Pending tools" value={stats.data?.toolsPending} to="/admin/tools" />
        <Stat Icon={Box} label="Approved tools" value={stats.data?.toolsApproved} to="/admin/tools" />
        <Stat Icon={BookOpen} label="Stories" value={stats.data?.stories} to="/admin/stories" />
        <Stat Icon={Mail} label="Messages" value={stats.data?.messages} to="/admin/messages" />
        <Stat Icon={Users} label="Users" value={stats.data?.users} to="/admin/users" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
        <Panel title="Tools waiting for review" count={pendingTools.length} to="/admin/tools" linkLabel="Review all tools">
          {pending.loading && !pending.data ? (
            <Loader />
          ) : pending.error ? (
            <Alert type="error">{pending.error}</Alert>
          ) : pendingTools.length ? (
            <ul className="divide-y divide-slate-200">
              {pendingTools.slice(0, 5).map((tool) => (
                <li key={tool._id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link to={`/tools/${tool._id}`} className="font-bold hover:underline">
                      {tool.name}
                    </Link>
                    <p className="text-sm text-slate-600">
                      <span className="capitalize">{tool.category}</span> · {tool.submittedBy?.name || 'Former member'} · {formatDate(tool.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" disabled={busyId === tool._id} onClick={() => setStatus(tool, 'approved')} className="btn btn-sm border border-green-300 bg-white text-green-800 hover:bg-green-50">
                      <Check size={16} aria-hidden="true" /> Approve <span className="sr-only">{tool.name}</span>
                    </button>
                    <button type="button" disabled={busyId === tool._id} onClick={() => setStatus(tool, 'rejected')} className="btn-danger btn-sm">
                      <X size={16} aria-hidden="true" /> Reject <span className="sr-only">{tool.name}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-600">Nothing is waiting for review.</p>
          )}
        </Panel>

        <Panel title="Recent stories" to="/admin/stories" linkLabel="Moderate stories">
          {stories.loading && !stories.data ? (
            <Loader />
          ) : stories.error ? (
            <Alert type="error">{stories.error}</Alert>
          ) : recentStories.length ? (
            <ul className="space-y-3">
              {recentStories.map((story) => (
                <li key={story._id}>
                  <Link to={`/stories/${story._id}`} className="flex gap-4 rounded-xl border border-slate-200 p-3 hover:border-amber-400">
                    <StoryMedia story={story} className="h-16 !w-20 shrink-0 rounded-lg" />
                    <div className="min-w-0">
                      <p className="line-clamp-2 font-bold leading-snug">{story.title}</p>
                      <p className="mt-1 text-xs text-slate-600">
                        {story.createdBy?.name || 'Former member'} · {formatDate(story.createdAt)}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-600">No stories yet.</p>
          )}
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title="Newest users" to="/admin/users" linkLabel="Manage users">
          {users.loading && !users.data ? (
            <Loader />
          ) : users.error ? (
            <Alert type="error">{users.error}</Alert>
          ) : recentUsers.length ? (
            <ul className="divide-y divide-slate-200">
              {recentUsers.map((account) => (
                <li key={account._id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-bold">{account.name}</p>
                    <p className="break-all text-sm text-slate-600">{account.email}</p>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <span className={account.role === 'admin' ? 'badge-pending' : 'badge-neutral'}>{account.role}</span>
                    <span className="whitespace-nowrap">Joined {formatDate(account.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-600">No users yet.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
