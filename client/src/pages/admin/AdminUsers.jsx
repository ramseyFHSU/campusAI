import { useState } from 'react';
import { Search, Trash2, UserCog } from 'lucide-react';
import api from '../../api/axios';
import useApi from '../../hooks/useApi';
import useDebounce from '../../hooks/useDebounce';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../context/AuthContext';
import { apiError } from '../../utils/errors';
import { formatDate, plural } from '../../utils/format';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import Pagination from '../../components/common/Pagination';

export default function AdminUsers() {
  usePageTitle('Users');
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [flash, setFlash] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState('');
  const search = useDebounce(q.trim());

  const { data, loading, error, reload } = useApi(() => api.get('/users', { params: { page, limit: 20, q: search || undefined } }), [search, page], 'We could not load the users.');
  const users = data?.items || [];

  const act = async (account, request, done, fallback) => {
    setActionError('');
    setFlash('');
    setBusyId(account._id);
    try {
      await request();
      setFlash(done);
      reload();
    } catch (ex) {
      setActionError(apiError(ex, fallback));
    } finally {
      setBusyId('');
    }
  };

  const toggleRole = (account) => {
    const role = account.role === 'admin' ? 'user' : 'admin';
    const question =
      role === 'admin'
        ? `Make ${account.name} an admin? They will be able to manage users, tools, stories and messages.`
        : `Remove admin access from ${account.name}?`;
    if (!window.confirm(question)) return;
    act(account, () => api.put(`/users/${account._id}`, { role }), `${account.name} is now ${role === 'admin' ? 'an admin' : 'a regular user'}.`, 'The role could not be changed.');
  };

  const remove = (account) => {
    if (!window.confirm(`Delete the account for ${account.name} (${account.email})?\n\nThey will be signed out and unable to sign in. Tools and stories they contributed stay published without an author.`)) return;
    act(account, () => api.delete(`/users/${account._id}`), `${account.name}'s account was deleted.`, 'The account could not be deleted.');
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="mt-2 text-slate-600">Manage accounts and who has admin access.</p>
        </div>
        <div className="relative w-full max-w-sm">
          <label htmlFor="user-search" className="sr-only">
            Search users by name or email
          </label>
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} aria-hidden="true" />
          <input
            id="user-search"
            type="search"
            className="input pl-11"
            placeholder="Search by name or email"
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
          <Loader className="px-5" label="Loading users" />
        ) : error ? (
          <Alert type="error" className="m-5">
            {error}{' '}
            <button type="button" className="link" onClick={reload}>
              Try again
            </button>
          </Alert>
        ) : users.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Joined</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((account) => {
                  const isMe = account._id === me?.id;
                  const busy = busyId === account._id;
                  return (
                    <tr key={account._id}>
                      <td className="font-bold">
                        {account.name} {isMe && <span className="badge-info ml-1">You</span>}
                      </td>
                      <td className="break-all text-slate-700">{account.email}</td>
                      <td>
                        <span className={account.role === 'admin' ? 'badge-pending' : 'badge-neutral'}>{account.role}</span>
                      </td>
                      <td className="whitespace-nowrap text-slate-600">{formatDate(account.createdAt)}</td>
                      <td>
                        {isMe ? (
                          <p className="text-right text-sm text-slate-600">Another admin must change your role.</p>
                        ) : (
                          <div className="flex justify-end gap-2">
                            <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => toggleRole(account)}>
                              <UserCog size={15} aria-hidden="true" />
                              {account.role === 'admin' ? 'Remove admin' : 'Make admin'} <span className="sr-only">: {account.name}</span>
                            </button>
                            <button type="button" className="btn-danger btn-sm" disabled={busy} onClick={() => remove(account)}>
                              <Trash2 size={15} aria-hidden="true" /> Delete <span className="sr-only">{account.name}</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-6 text-slate-600">{search ? 'No users match your search.' : 'No users yet.'}</p>
        )}
      </div>

      {data && (
        <p className="mt-3 text-sm text-slate-600" role="status">
          {plural(data.total, 'user')}
        </p>
      )}
      <Pagination page={data?.page || page} pages={data?.pages} onChange={setPage} label="User pages" />
    </>
  );
}
