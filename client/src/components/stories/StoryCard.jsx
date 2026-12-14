import { Link } from 'react-router-dom';
import { Calendar, MessageSquare, PlayCircle, UserRound } from 'lucide-react';
import { mediaUrl } from '../../utils/media';
import { formatDate, plural } from '../../utils/format';

/** Image, video frame, or a neutral placeholder for a story. Decorative: the title carries the meaning. */
export function StoryMedia({ story, className = 'h-44' }) {
  const src = mediaUrl(story.mediaUrl);
  if (story.mediaType === 'image' && src) {
    return <img src={src} alt="" loading="lazy" className={`w-full object-cover ${className}`} />;
  }
  if (story.mediaType === 'video' && src) {
    return (
      <div className={`relative w-full overflow-hidden bg-ink ${className}`}>
        <video src={`${src}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" className="h-full w-full object-cover" />
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-xs font-bold text-white">
          <PlayCircle size={14} aria-hidden="true" /> Video
        </span>
      </div>
    );
  }
  return <div className={`photo-card w-full ${className}`} aria-hidden="true" />;
}

export default function StoryCard({ story }) {
  const comments = story.commentCount ?? story.comments?.length ?? 0;
  return (
    <article className="card relative flex h-full flex-col overflow-hidden transition focus-within:border-amber-400 hover:border-amber-300 hover:shadow-md">
      <StoryMedia story={story} />
      <div className="flex flex-1 flex-col p-5">
        <h3 className="card-title">
          {/* The link covers the whole card but is announced once, by title. */}
          <Link to={`/stories/${story._id}`} className="after:absolute after:inset-0 hover:underline">
            {story.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-slate-700">{story.content}</p>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
          <li className="flex items-center gap-1">
            <UserRound size={14} aria-hidden="true" />
            {story.createdBy?.name || 'Former member'}
          </li>
          {story.createdAt && (
            <li className="flex items-center gap-1">
              <Calendar size={14} aria-hidden="true" />
              <time dateTime={story.createdAt}>{formatDate(story.createdAt)}</time>
            </li>
          )}
          <li className="flex items-center gap-1">
            <MessageSquare size={14} aria-hidden="true" />
            {plural(comments, 'comment')}
          </li>
        </ul>
      </div>
    </article>
  );
}
