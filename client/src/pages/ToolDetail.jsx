import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Users } from 'lucide-react';
import api from '../api/axios';
import useApi from '../hooks/useApi';
import usePageTitle from '../hooks/usePageTitle';
import { audienceLabel } from '../constants';
import { safeExternalUrl } from '../utils/media';
import { formatDate } from '../utils/format';
import { ToolLogo } from '../components/tools/ToolCard';
import Alert from '../components/common/Alert';
import Loader from '../components/common/Loader';
import StatusBadge from '../components/common/StatusBadge';

const BackLink = () => (
  <Link to="/tools" className="link inline-flex items-center gap-2">
    <ArrowLeft size={18} aria-hidden="true" /> Back to tools
  </Link>
);

export default function ToolDetail() {
  const { id } = useParams();
  const { data: tool, loading, error } = useApi(() => api.get(`/tools/${id}`), [id], 'We could not load this tool.');
  usePageTitle(tool?.name || 'AI tool');

  if (loading) return <Loader className="page-wrap" label="Loading tool" />;
  if (error) {
    return (
      <section className="page-wrap py-10">
        <BackLink />
        <Alert type="error" className="mt-5">
          {error}
        </Alert>
      </section>
    );
  }

  const url = safeExternalUrl(tool.url);
  const audiences = tool.mainUsers?.length ? tool.mainUsers.map(audienceLabel).join(', ') : 'Everyone';

  return (
    <section className="page-wrap py-8 md:py-10">
      <BackLink />

      {tool.status !== 'approved' && (
        <Alert type={tool.status === 'rejected' ? 'error' : 'info'} className="mt-5" title={tool.status === 'rejected' ? 'This tool was not approved' : 'Waiting for review'}>
          {tool.status === 'rejected' ? 'It is not listed in the public directory.' : 'Only you and the admins can see this page until it is approved.'}
          {tool.adminNotes && <p className="mt-2 whitespace-pre-wrap">Reviewer notes: {tool.adminNotes}</p>}
        </Alert>
      )}

      <div className="soft-card mt-6 grid gap-8 p-6 md:p-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-5">
            <ToolLogo tool={tool} className="h-20 w-20 text-3xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge-neutral">{tool.category || 'general'}</span>
                {tool.status !== 'approved' && <StatusBadge status={tool.status} />}
              </div>
              <h1 className="page-title mt-2 break-words">{tool.name}</h1>
            </div>
          </div>

          <p className="mt-6 text-lg leading-8 text-slate-800">{tool.description}</p>

          <h2 className="mt-8 text-xl font-bold">Purpose</h2>
          <p className="mt-2 leading-7 text-slate-700">{tool.purpose}</p>

          <h2 className="mt-8 text-xl font-bold">What it can do</h2>
          {tool.capabilities?.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {tool.capabilities.map((item) => (
                <li key={item} className="chip">
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-slate-600">No capabilities listed.</p>
          )}
        </div>

        <aside className="space-y-4" aria-label="Tool details">
          {url && (
            <a href={url} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
              Visit tool <ExternalLink size={18} aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          <div className="card p-5">
            <h2 className="font-bold">Best for</h2>
            <p className="mt-2 flex items-start gap-2 text-slate-700">
              <Users size={18} className="mt-1 shrink-0" aria-hidden="true" />
              {audiences}
            </p>
          </div>
          <div className="card p-5">
            <h2 className="font-bold">Tags</h2>
            {tool.tags?.length ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {tool.tags.map((tag) => (
                  <li key={tag} className="rounded-lg bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-900">
                    {tag}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-slate-600">No tags.</p>
            )}
          </div>
          <p className="px-1 text-sm text-slate-600">
            Submitted by {tool.submittedBy?.name || 'a former member'}
            {tool.createdAt && <> on {formatDate(tool.createdAt)}</>}.
          </p>
        </aside>
      </div>
    </section>
  );
}
