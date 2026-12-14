import { useState } from 'react';
import { Reply, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import useApi from '../../hooks/useApi';
import usePageTitle from '../../hooks/usePageTitle';
import { apiError } from '../../utils/errors';
import { formatDate, mailtoHref, plural } from '../../utils/format';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import Pagination from '../../components/common/Pagination';

export default function AdminMessages() {
  usePageTitle('Contact messages');
  const [page, setPage] = useState(1);
  const [flash, setFlash] = useState('');
  const [actionError, setActionError] = useState('');

  const { data, loading, error, reload } = useApi(() => api.get('/contact', { params: { page, limit: 20 } }), [page], 'We could not load the messages.');
  const items = data?.items || [];

  const remove = async (message) => {
    if (!window.confirm(`Delete the message from ${message.name}? This cannot be undone.`)) return;
    setActionError('');
    setFlash('');
    try {
      await api.delete(`/contact/${message._id}`);
      setFlash('Message deleted.');
      reload();
    } catch (ex) {
      setActionError(apiError(ex, 'The message could not be deleted.'));
    }
  };

  return (
    <>
      <h1 className="page-title">Contact messages</h1>
      <p className="mt-2 text-slate-600">{data ? plural(data.total, 'message') : 'Messages'} sent through the contact form, newest first.</p>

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

      <div className="mt-5">
        {loading && !data ? (
          <Loader label="Loading messages" />
        ) : error ? (
          <Alert type="error">
            {error}{' '}
            <button type="button" className="link" onClick={reload}>
              Try again
            </button>
          </Alert>
        ) : items.length ? (
          <ul className="space-y-4">
            {items.map((message) => (
              <li key={message._id}>
                <article className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="card-title break-words">{message.subject || 'No subject'}</h2>
                      <p className="mt-1 break-all text-sm text-slate-600">
                        {message.name} · {message.email} · <time dateTime={message.createdAt}>{formatDate(message.createdAt)}</time>
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <a href={mailtoHref(message.email, `Re: ${message.subject || 'Your message to CampusAI Hub'}`)} className="btn-outline btn-sm">
                        <Reply size={15} aria-hidden="true" /> Reply <span className="sr-only">to {message.name} by email</span>
                      </a>
                      <button type="button" onClick={() => remove(message)} className="btn-danger btn-sm">
                        <Trash2 size={15} aria-hidden="true" /> Delete <span className="sr-only">message from {message.name}</span>
                      </button>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap break-words leading-7 text-slate-800">{message.message}</p>
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card p-6 text-slate-600">No messages yet.</p>
        )}
      </div>

      <Pagination page={data?.page || page} pages={data?.pages} onChange={setPage} label="Message pages" />
    </>
  );
}
