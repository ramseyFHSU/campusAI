import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Pencil, Trash2, X } from 'lucide-react';
import api from '../../api/axios';
import useApi from '../../hooks/useApi';
import usePageTitle from '../../hooks/usePageTitle';
import { AUDIENCES, CATEGORIES, audienceLabel } from '../../constants';
import { apiError } from '../../utils/errors';
import { safeExternalUrl } from '../../utils/media';
import { formatDate, titleCase } from '../../utils/format';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';

const FILTERS = [
  ['pending', 'Pending'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['', 'All'],
];

/** Ask for an optional reason, then reject. Replaces the browser prompt(). */
function RejectDialog({ tool, onClose, onDone }) {
  const [notes, setNotes] = useState(tool.adminNotes || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.patch(`/tools/${tool._id}/status`, { status: 'rejected', adminNotes: notes.trim() });
      onDone(`“${tool.name}” was rejected.`);
    } catch (ex) {
      setError(apiError(ex, 'The tool could not be rejected.'));
      setSaving(false);
    }
  };

  return (
    <Modal title={`Reject “${tool.name}”`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert type="error">{error}</Alert>}
        <div>
          <label htmlFor="reject-notes" className="label">
            Reason (shown to the person who submitted it)
          </label>
          <textarea id="reject-notes" className="input" maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} aria-describedby="reject-notes-hint" />
          <span id="reject-notes-hint" className="field-hint">
            Optional, but it helps them improve the submission.
          </span>
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-danger" disabled={saving}>
            {saving ? 'Rejecting…' : 'Reject tool'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function EditDialog({ tool, onClose, onDone }) {
  const [form, setForm] = useState({
    name: tool.name || '',
    url: tool.url || '',
    category: tool.category || 'general',
    description: tool.description || '',
    purpose: tool.purpose || '',
    capabilities: (tool.capabilities || []).join(', '),
    tags: (tool.tags || []).join(', '),
    mainUsers: tool.mainUsers || [],
    adminNotes: tool.adminNotes || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const toggleAudience = (value) =>
    setForm((current) => ({
      ...current,
      mainUsers: current.mainUsers.includes(value) ? current.mainUsers.filter((item) => item !== value) : [...current.mainUsers, value],
    }));

  // Offer the tool's current category even if it is not in the standard list.
  const categories = CATEGORIES.includes(form.category) ? CATEGORIES : [form.category, ...CATEGORIES];

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.put(`/tools/${tool._id}`, form);
      onDone(`“${form.name}” was updated.`);
    } catch (ex) {
      setError(apiError(ex, 'The changes could not be saved.'));
      setSaving(false);
    }
  };

  return (
    <Modal title="Edit tool" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert type="error">{error}</Alert>}
        <div>
          <label htmlFor="edit-name" className="label">
            Tool name
          </label>
          <input id="edit-name" className="input" required minLength={2} maxLength={100} value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label htmlFor="edit-url" className="label">
            Link
          </label>
          <input id="edit-url" className="input" type="url" pattern="https?://.+" required maxLength={500} value={form.url} onChange={set('url')} />
        </div>
        <div>
          <label htmlFor="edit-category" className="label">
            Category
          </label>
          <select id="edit-category" className="input" value={form.category} onChange={set('category')}>
            {categories.map((category) => (
              <option key={category} value={category}>
                {titleCase(category)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="edit-description" className="label">
            Description
          </label>
          <textarea id="edit-description" className="input" required minLength={10} maxLength={1000} value={form.description} onChange={set('description')} />
        </div>
        <div>
          <label htmlFor="edit-purpose" className="label">
            Purpose
          </label>
          <textarea id="edit-purpose" className="input" required minLength={10} maxLength={1000} value={form.purpose} onChange={set('purpose')} />
        </div>
        <div>
          <label htmlFor="edit-capabilities" className="label">
            Capabilities (comma-separated)
          </label>
          <input id="edit-capabilities" className="input" value={form.capabilities} onChange={set('capabilities')} />
        </div>
        <div>
          <label htmlFor="edit-tags" className="label">
            Tags (comma-separated)
          </label>
          <input id="edit-tags" className="input" value={form.tags} onChange={set('tags')} />
        </div>
        <fieldset>
          <legend className="label">Main users</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {AUDIENCES.map(({ value, label }) => (
              <label key={value} className="flex min-h-[36px] items-center gap-2 text-sm">
                <input type="checkbox" className="checkbox" checked={form.mainUsers.includes(value)} onChange={() => toggleAudience(value)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="edit-notes" className="label">
            Reviewer notes (visible to the submitter, not the public)
          </label>
          <textarea id="edit-notes" className="input" maxLength={1000} value={form.adminNotes} onChange={set('adminNotes')} />
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminTools() {
  usePageTitle('Tool submissions');
  const [filter, setFilter] = useState('pending');
  const [dialog, setDialog] = useState(null); // { type: 'edit' | 'reject', tool }
  const [flash, setFlash] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState('');

  const { data, loading, error, reload } = useApi(() => api.get('/tools/admin/all', { params: { status: filter || undefined } }), [filter], 'We could not load the tools.');
  const items = data || [];

  const finish = (message) => {
    setDialog(null);
    setFlash(message);
    reload();
  };

  const act = async (tool, request, done, fallback) => {
    setActionError('');
    setFlash('');
    setBusyId(tool._id);
    try {
      await request();
      finish(done);
    } catch (ex) {
      setActionError(apiError(ex, fallback));
    } finally {
      setBusyId('');
    }
  };

  const approve = (tool) => act(tool, () => api.patch(`/tools/${tool._id}/status`, { status: 'approved' }), `“${tool.name}” is approved and listed.`, 'The tool could not be approved.');
  const remove = (tool) => {
    if (!window.confirm(`Delete “${tool.name}”? This cannot be undone.`)) return;
    act(tool, () => api.delete(`/tools/${tool._id}`), `“${tool.name}” was deleted.`, 'The tool could not be deleted.');
  };

  return (
    <>
      <h1 className="page-title">Tool submissions</h1>
      <p className="mt-2 text-slate-600">Approve, reject, edit or remove submitted tools. Only approved tools are public.</p>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {FILTERS.map(([value, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={`min-h-[40px] rounded-full border px-4 text-sm font-bold ${filter === value ? 'border-ink bg-ink text-white' : 'border-slate-400 bg-white text-slate-800 hover:border-ink'}`}
          >
            {label}
          </button>
        ))}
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

      <div className="mt-5">
        {loading && !data ? (
          <Loader label="Loading tools" />
        ) : error ? (
          <Alert type="error">
            {error}{' '}
            <button type="button" className="link" onClick={reload}>
              Try again
            </button>
          </Alert>
        ) : items.length ? (
          <ul className="space-y-4">
            {items.map((tool) => {
              const url = safeExternalUrl(tool.url);
              const busy = busyId === tool._id;
              return (
                <li key={tool._id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="card-title break-words">
                          <Link to={`/tools/${tool._id}`} className="hover:underline">
                            {tool.name}
                          </Link>
                        </h2>
                        <StatusBadge status={tool.status} />
                        <span className="badge-neutral">{tool.category}</span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-700">{tool.description}</p>
                      <p className="mt-2 text-sm text-slate-600">
                        {tool.submittedBy ? `${tool.submittedBy.name} (${tool.submittedBy.email})` : 'Former member'} · {formatDate(tool.createdAt)}
                        {tool.mainUsers?.length > 0 && <> · For {tool.mainUsers.map(audienceLabel).join(', ')}</>}
                      </p>
                      {url ? (
                        <a href={url} target="_blank" rel="noopener noreferrer" className="link mt-1 inline-flex items-center gap-1 break-all text-sm">
                          {tool.url} <ExternalLink size={14} aria-hidden="true" />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      ) : (
                        <p className="mt-1 break-all text-sm font-bold text-red-800">Link is not a valid web address: {tool.url}</p>
                      )}
                      {tool.adminNotes && <p className="mt-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-800">Reviewer notes: {tool.adminNotes}</p>}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {tool.status !== 'approved' && (
                        <button type="button" className="btn btn-sm border border-green-300 bg-white text-green-800 hover:bg-green-50" disabled={busy} onClick={() => approve(tool)}>
                          <Check size={16} aria-hidden="true" /> Approve <span className="sr-only">{tool.name}</span>
                        </button>
                      )}
                      {tool.status !== 'rejected' && (
                        <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => setDialog({ type: 'reject', tool })}>
                          <X size={16} aria-hidden="true" /> Reject <span className="sr-only">{tool.name}</span>
                        </button>
                      )}
                      <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => setDialog({ type: 'edit', tool })}>
                        <Pencil size={15} aria-hidden="true" /> Edit <span className="sr-only">{tool.name}</span>
                      </button>
                      <button type="button" className="btn-danger btn-sm" disabled={busy} onClick={() => remove(tool)}>
                        <Trash2 size={15} aria-hidden="true" /> Delete <span className="sr-only">{tool.name}</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="card p-6 text-slate-600">{filter ? `No ${filter} tools.` : 'No tools have been submitted yet.'}</p>
        )}
      </div>

      {dialog?.type === 'reject' && <RejectDialog tool={dialog.tool} onClose={() => setDialog(null)} onDone={finish} />}
      {dialog?.type === 'edit' && <EditDialog tool={dialog.tool} onClose={() => setDialog(null)} onDone={finish} />}
    </>
  );
}
