import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Mail, Send, UserRound, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import { apiError } from '../utils/errors';
import { Badge } from '../components/brand/Brand';
import AuthLayout from '../components/layout/AuthLayout';
import Alert from '../components/common/Alert';
import Loader from '../components/common/Loader';
import PasswordField from '../components/common/PasswordField';

const benefits = [
  [Send, 'Submit AI tools', 'Suggest tools that help with coursework, teaching or research.'],
  [BookOpen, 'Share campus stories', 'Tell others what worked, and what did not.'],
  [Users, 'Join the community', 'Comment, compare notes and learn from peers.'],
];

const PASSWORD_MIN = 8;

export default function SignUp() {
  usePageTitle('Create an account');
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Loader className="page-wrap" label="Checking your session" />;
  if (user) return <Navigate to="/my-contributions" replace />;

  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate(from?.pathname || '/my-contributions', { replace: true });
    } catch (ex) {
      setError(apiError(ex, 'We could not create your account. Please try again.'));
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      intro={
        <>
          <Badge>AI for every campus</Badge>
          <p className="display-title mt-5">
            Join CampusAI and Shape the Future of <span className="accent">Education</span>
          </p>
          <p className="lead mt-5 max-w-xl">Create an account to submit tools, share stories and take part in the discussion.</p>
          <ul className="mt-8 space-y-6">
            {benefits.map(([Icon, title, description]) => (
              <li className="flex items-start gap-4" key={title}>
                <div className="soft-icon h-12 w-12">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <div>
                  <p className="font-bold leading-tight">{title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      }
    >
      <h1 className="text-3xl font-extrabold tracking-[-.03em]">Create your account</h1>
      <p className="mt-2 text-slate-600">It takes less than a minute.</p>

      {error && (
        <Alert type="error" className="mt-5">
          {error}
        </Alert>
      )}

      <form onSubmit={submit} className="mt-6 space-y-5">
        <div>
          <label htmlFor="signup-name" className="label">
            Full name
          </label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} aria-hidden="true" />
            <input id="signup-name" className="input pl-12" autoComplete="name" minLength={2} maxLength={80} value={form.name} onChange={(event) => set('name')(event.target.value)} required />
          </div>
        </div>
        <div>
          <label htmlFor="signup-email" className="label">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} aria-hidden="true" />
            <input
              id="signup-email"
              className="input pl-12"
              type="email"
              autoComplete="email"
              maxLength={254}
              placeholder="you@university.edu"
              value={form.email}
              onChange={(event) => set('email')(event.target.value)}
              required
            />
          </div>
        </div>
        <PasswordField label="Password" value={form.password} onChange={set('password')} autoComplete="new-password" minLength={PASSWORD_MIN} hint={`At least ${PASSWORD_MIN} characters.`} />
        <PasswordField label="Confirm password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" minLength={PASSWORD_MIN} />

        <label className="flex items-start gap-3 text-sm leading-6 text-slate-700">
          <input type="checkbox" className="checkbox mt-0.5" required />
          <span>I agree to the Terms of Service and Privacy Policy.</span>
        </label>

        <button type="submit" className="btn-primary w-full text-lg" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Sign Up'} <ArrowRight aria-hidden="true" />
        </button>
      </form>

      <div className="my-6 h-px bg-slate-200" />
      <p className="text-center text-slate-700">
        Already have an account?{' '}
        <Link className="link" to="/signin" state={from ? { from } : undefined}>
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
