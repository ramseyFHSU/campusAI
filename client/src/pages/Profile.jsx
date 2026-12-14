import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Trash2, Upload } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import { apiError } from '../utils/errors';
import { mediaUrl } from '../utils/media';
import Alert from '../components/common/Alert';
import Avatar from '../components/common/Avatar';
import FileField from '../components/common/FileField';
import PasswordField from '../components/common/PasswordField';

const NO_STATUS = { type: '', message: '' };
const NO_PASSWORDS = { currentPassword: '', newPassword: '', confirm: '' };

/** One independent form on the profile page, with its own result message. */
function Section({ title, description, status, onSubmit, children }) {
  return (
    <form onSubmit={onSubmit} className="card p-5 sm:p-6">
      <h2 className="text-xl font-bold">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      {status.message && (
        <Alert type={status.type} className="mt-4">
          {status.message}
        </Alert>
      )}
      <div className="mt-5 space-y-4">{children}</div>
    </form>
  );
}

export default function Profile() {
  usePageTitle('Profile');
  const { user, updateUser, replaceToken } = useAuth();

  const [details, setDetails] = useState({ name: user?.name || '', email: user?.email || '' });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [passwords, setPasswords] = useState(NO_PASSWORDS);
  const [status, setStatus] = useState({ avatar: NO_STATUS, details: NO_STATUS, password: NO_STATUS });
  const [busy, setBusy] = useState('');

  // Preview the chosen picture before it is uploaded.
  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const report = (section, type, message) => setStatus((current) => ({ ...current, [section]: { type, message } }));

  /** Run one section's request and show its outcome inside that section. */
  const run = async (section, request, success, fallback) => {
    report(section, '', '');
    setBusy(section);
    try {
      await request();
      report(section, 'success', success);
    } catch (error) {
      report(section, 'error', apiError(error, fallback));
    } finally {
      setBusy('');
    }
  };

  const uploadAvatar = (event) => {
    event.preventDefault();
    if (!avatarFile) return;
    run(
      'avatar',
      async () => {
        const data = new FormData();
        data.append('avatar', avatarFile);
        updateUser((await api.put('/auth/me/avatar', data)).data);
        setAvatarFile(null);
      },
      'Profile picture updated.',
      'The picture could not be uploaded.',
    );
  };

  const removeAvatar = () => {
    if (!window.confirm('Remove your profile picture?')) return;
    run('avatar', async () => updateUser((await api.delete('/auth/me/avatar')).data), 'Profile picture removed.', 'The picture could not be removed.');
  };

  const saveDetails = (event) => {
    event.preventDefault();
    run(
      'details',
      async () => {
        const { data } = await api.put('/auth/me', { name: details.name.trim(), email: details.email.trim() });
        updateUser(data);
        setDetails({ name: data.name, email: data.email });
      },
      'Account details saved.',
      'Your details could not be saved.',
    );
  };

  const changePassword = (event) => {
    event.preventDefault();
    if (passwords.newPassword !== passwords.confirm) {
      report('password', 'error', 'The two new passwords do not match.');
      return;
    }
    run(
      'password',
      async () => {
        const { data } = await api.put('/auth/me/password', { currentPassword: passwords.currentPassword, newPassword: passwords.newPassword });
        replaceToken(data.token); // keeps this device signed in; other sessions are signed out
        setPasswords(NO_PASSWORDS);
      },
      'Password updated. Other devices have been signed out.',
      'Your password could not be changed.',
    );
  };

  return (
    <section className="page-narrow space-y-6 py-8 md:py-10">
      <div>
        <Link to="/my-contributions" className="link inline-flex items-center gap-2">
          <ArrowLeft size={18} aria-hidden="true" /> My dashboard
        </Link>
        <h1 className="page-title mt-4">Profile</h1>
        <p className="mt-2 text-slate-600">Manage how you appear on CampusAI Hub and how you sign in.</p>
      </div>

      <Section title="Profile picture" description="Shown next to your stories and comments." status={status.avatar} onSubmit={uploadAvatar}>
        <div className="flex flex-wrap items-start gap-5">
          <Avatar user={user} src={avatarPreview || mediaUrl(user?.avatar)} className="h-24 w-24 text-3xl" />
          <div className="min-w-[220px] flex-1">
            <FileField label="Choose a new picture" file={avatarFile} onChange={setAvatarFile} />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn-primary" disabled={!avatarFile || busy === 'avatar'}>
            <Upload size={18} aria-hidden="true" /> {busy === 'avatar' ? 'Saving…' : 'Upload picture'}
          </button>
          {user?.avatar && (
            <button type="button" className="btn-danger" onClick={removeAvatar} disabled={busy === 'avatar'}>
              <Trash2 size={18} aria-hidden="true" /> Remove picture
            </button>
          )}
        </div>
      </Section>

      <Section title="Account details" status={status.details} onSubmit={saveDetails}>
        <div>
          <label htmlFor="profile-name" className="label">
            Full name
          </label>
          <input id="profile-name" className="input" required minLength={2} maxLength={80} autoComplete="name" value={details.name} onChange={(event) => setDetails({ ...details, name: event.target.value })} />
        </div>
        <div>
          <label htmlFor="profile-email" className="label">
            Email
          </label>
          <input id="profile-email" className="input" type="email" required maxLength={254} autoComplete="email" value={details.email} onChange={(event) => setDetails({ ...details, email: event.target.value })} aria-describedby="profile-email-hint" />
          <span id="profile-email-hint" className="field-hint">
            You sign in with this address.
          </span>
        </div>
        <button type="submit" className="btn-primary" disabled={busy === 'details'}>
          {busy === 'details' ? 'Saving…' : 'Save details'}
        </button>
      </Section>

      <Section title="Change password" description="Changing your password signs you out on other devices." status={status.password} onSubmit={changePassword}>
        <PasswordField label="Current password" value={passwords.currentPassword} onChange={(value) => setPasswords({ ...passwords, currentPassword: value })} autoComplete="current-password" />
        <PasswordField label="New password" value={passwords.newPassword} onChange={(value) => setPasswords({ ...passwords, newPassword: value })} autoComplete="new-password" minLength={8} hint="At least 8 characters." />
        <PasswordField label="Confirm new password" value={passwords.confirm} onChange={(value) => setPasswords({ ...passwords, confirm: value })} autoComplete="new-password" minLength={8} />
        <button type="submit" className="btn-primary" disabled={busy === 'password'}>
          {busy === 'password' ? 'Updating…' : 'Update password'}
        </button>
      </Section>
    </section>
  );
}
