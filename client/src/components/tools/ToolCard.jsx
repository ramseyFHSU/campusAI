import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { mediaUrl } from '../../utils/media';
import { audienceLabel } from '../../constants';

export function ToolLogo({ tool, className = 'h-12 w-12 text-xl' }) {
  const logo = mediaUrl(tool.logo);
  return logo ? (
    <img src={logo} alt="" loading="lazy" className={`shrink-0 rounded-xl border border-slate-200 bg-white object-contain ${className}`} />
  ) : (
    <div className={`gold-icon font-extrabold ${className}`} aria-hidden="true">
      {(tool.name?.trim()?.[0] || 'A').toUpperCase()}
    </div>
  );
}

export default function ToolCard({ tool }) {
  const audiences = tool.mainUsers?.length ? tool.mainUsers.map(audienceLabel).join(', ') : 'Everyone';
  return (
    <article className="card flex h-full min-w-0 flex-col gap-4 p-5 transition hover:border-amber-300 hover:shadow-md">
      <div className="flex min-w-0 items-center gap-3">
        <ToolLogo tool={tool} />
        <div className="min-w-0">
          <h3 className="card-title truncate">{tool.name}</h3>
          <p className="text-xs font-bold capitalize text-amber-800">{tool.category || 'General'}</p>
        </div>
      </div>

      <p className="line-clamp-3 flex-1 text-sm leading-6 text-slate-700">{tool.description}</p>

      <dl className="grid min-w-0 grid-cols-1 gap-1 text-sm text-slate-700">
        {tool.capabilities?.length > 0 && (
          <div className="flex min-w-0 gap-2">
            <dt className="shrink-0 font-bold">Good for</dt>
            <dd className="min-w-0 truncate">{tool.capabilities.slice(0, 2).join(', ')}</dd>
          </div>
        )}
        <div className="flex min-w-0 gap-2">
          <dt className="shrink-0 font-bold">Users</dt>
          <dd className="min-w-0 truncate">{audiences}</dd>
        </div>
      </dl>

      <Link to={`/tools/${tool._id}`} className="btn-soft btn-sm mt-auto w-full">
        View details <span className="sr-only">for {tool.name}</span>
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </article>
  );
}
