import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Trash2, UserRound, Wrench } from 'lucide-react';
import api from '../api/axios';
import usePageTitle from '../hooks/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../utils/errors';
import { mediaUrl } from '../utils/media';
import { formatDate, plural } from '../utils/format';
import Alert from '../components/common/Alert';
import Avatar from '../components/common/Avatar';
import Loader from '../components/common/Loader';

const BackLink = () => (
  <Link to="/stories" className="link inline-flex items-center gap-2">
    <ArrowLeft size={18} aria-hidden="true" /> Back to stories
  </Link>
);

const idOf = (value) => String(value?._id || value || '');

export default function StoryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [story, setStory] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [flash, setFlash] = useState(location.state?.flash || '');
  const [commentText, setCommentText] = useState('');
  const [busy, setBusy] = useState(false);

  usePageTitle(story?.title || 'Story');

  useEffect(() => {
    let current = true;
    setStory(null);
    setLoadError('');
    api
      .get(`/stories/${id}`)
      .then((response) => current && setStory(response.data))
      .catch((error) => current && setLoadError(apiError(error, 'We could not load this story.')));
    return () => {
      current = false;
    };
  }, [id]);

  if (loadError) {
    return (
      <section className="page-narrow py-10">
        <BackLink />
        <Alert type="error" className="mt-5">
          {loadError}
        </Alert>
      </section>
    );
  }
  if (!story) return <Loader className="page-narrow" label="Loading story" />;

  const isAdmin = user?.role === 'admin';
  const canDeleteStory = user && (isAdmin || idOf(story.createdBy) === String(user.id));
  const media = mediaUrl(story.mediaUrl);
  const comments = story.comments || [];

  // Run a request, showing any failure above the comments.
  const run = async (request, fallback) => {
    setActionError('');
    setFlash('');
    setBusy(true);
    try {
      return await request();
    } catch (error) {
      setActionError(apiError(error, fallback));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const submitComment = async (event) => {
    event.preventDefault();
    if (!commentText.trim()) return;
    const response = await run(() => api.post(`/stories/${id}/comments`, { text: commentText.trim() }), 'Your comment could not be posted.');
    if (response) {
      setStory(response.data);
      setCommentText('');
    }
  };

  const removeComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    const response = await run(() => api.delete(`/stories/${id}/comments/${commentId}`), 'The comment could not be deleted.');
    if (response) setStory(response.data);
  };

  const removeStory = async () => {
    if (!window.confirm('Delete this story and its comments? This cannot be undone.')) return;
    const response = await run(() => api.delete(`/stories/${id}`), 'The story could not be deleted.');
    if (response) navigate('/stories');
  };

  return (
    <section className="page-narrow py-8 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <BackLink />
        {canDeleteStory && (
          <button type="button" onClick={removeStory} disabled={busy} className="btn-danger btn-sm">
            <Trash2 size={16} aria-hidden="true" /> Delete story
          </button>
        )}
      </div>

      {flash && (
        <Alert type="success" className="mt-5" onDismiss={() => setFlash('')}>
          {flash}
        </Alert>
      )}

      <article className="soft-card mt-6 overflow-hidden">
        {story.mediaType === 'image' && media && <img src={media} alt="" className="max-h-[520px] w-full object-cover" />}
        {story.mediaType === 'video' && media && (
          <video src={media} controls preload="metadata" playsInline className="max-h-[520px] w-full bg-ink" aria-label={`Video for ${story.title}`} />
        )}
        <div className="p-6 md:p-8">
          <h1 className="page-title break-words">{story.title}</h1>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <UserRound size={16} aria-hidden="true" />
              {story.createdBy?.name || 'Former member'}
            </li>
            {story.createdAt && (
              <li className="flex items-center gap-2">
                <Calendar size={16} aria-hidden="true" />
                <time dateTime={story.createdAt}>{formatDate(story.createdAt)}</time>
              </li>
            )}
            {story.relatedTool?.name && (
              <li className="flex items-center gap-2">
                <Wrench size={16} aria-hidden="true" />
                <Link to={`/tools/${story.relatedTool._id}`} className="link">
                  {story.relatedTool.name}
                </Link>
              </li>
            )}
          </ul>
          <p className="mt-6 whitespace-pre-wrap break-words text-lg leading-8 text-slate-800">{story.content}</p>
        </div>
      </article>

      <section className="soft-card mt-6 p-6 md:p-8" aria-labelledby="comments-heading">
        <h2 id="comments-heading" className="text-xl font-bold">
          {plural(comments.length, 'comment')}
        </h2>

        {actionError && (
          <Alert type="error" className="mt-4">
            {actionError}
          </Alert>
        )}

        {user ? (
          <form onSubmit={submitComment} className="mt-5">
            <label htmlFor="comment" className="label">
              Add a comment
            </label>
            <textarea id="comment" className="input" maxLength={1000} required value={commentText} onChange={(event) => setCommentText(event.target.value)} />
            <button type="submit" className="btn-primary mt-3" disabled={busy || !commentText.trim()}>
              {busy ? 'Posting…' : 'Post comment'}
            </button>
          </form>
        ) : (
          <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-700">
            <Link to="/signin" state={{ from: location }} className="link">
              Sign in
            </Link>{' '}
            to comment on this story.
          </p>
        )}

        {comments.length > 0 && (
          <ul className="mt-6 space-y-4">
            {comments.map((comment) => {
              const canDelete = user && (isAdmin || idOf(comment.createdBy) === String(user.id));
              return (
                <li key={comment._id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar user={comment.createdBy} className="h-9 w-9 text-sm" />
                      <div>
                        <p className="font-bold leading-tight">{comment.createdBy?.name || 'Former member'}</p>
                        <time className="text-xs text-slate-600" dateTime={comment.createdAt}>
                          {formatDate(comment.createdAt)}
                        </time>
                      </div>
                    </div>
                    {canDelete && (
                      <button type="button" onClick={() => removeComment(comment._id)} disabled={busy} className="btn-ghost btn-sm text-red-700 hover:bg-red-50 hover:text-red-800">
                        <Trash2 size={15} aria-hidden="true" /> Delete
                        <span className="sr-only">comment by {comment.createdBy?.name || 'former member'}</span>
                      </button>
                    )}
                  </div>
                  <p className="mt-3 whitespace-pre-wrap break-words leading-7 text-slate-800">{comment.text}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
