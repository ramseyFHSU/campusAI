import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Mail, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import { apiError } from '../utils/errors';
import { Badge } from '../components/brand/Brand';
import AuthLayout from '../components/layout/AuthLayout';
import Alert from '../components/common/Alert';
import Loader from '../components/common/Loader';
import PasswordField from '../components/common/PasswordField';

/** Where to go after signing in: back to the page that asked for it, else a sensible home. */
const destinationFor = (account, from) => {
  if (from?.pathname && !['/signin', '/signup'].includes(from.pathname)) return `${from.pathname}${from.search || ''}`;
  return account.role === 'admin' ? '/admin' : '/my-contributions';
};

export default function SignIn() {
  usePageTitle('Sign in');
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Loader className="page-wrap" label="Checking your session" />;
  if (user) return <Navigate to={destinationFor(user, from)} replace />;

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const account = await login(email.trim(), password);
      navigate(destinationFor(account, from), { replace: true });
    } catch (ex) {
      setError(apiError(ex, 'We could not sign you in. Please try again.'));
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      intro={
        <>
          <Badge>AI for every campus</Badge>
          <p className="display-title mt-5">
            Smarter Education Starts <span className="accent">Here.</span>
          </p>
          <p className="lead mt-5 max-w-xl">Sign in to submit AI tools, share campus stories and join the conversation.</p>
          <img src="/images/hero-signin.webp" alt="" width="1400" height="788" decoding="async" className="mt-6 hidden h-auto w-full max-w-[640px] object-contain lg:block" />
        </>
      }
    >
      <div className="soft-icon mx-auto h-14 w-14">
        <UserRound size={26} aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-center text-3xl font-extrabold tracking-[-.03em]">Welcome back</h1>
      <p className="mt-2 text-center text-slate-600">Sign in to your account to continue</p>

      {from && !error && (
        <Alert type="info" className="mt-5">
          Please sign in to continue.
        </Alert>
      )}
      {error && (
        <Alert type="error" className="mt-5">
          {error}
        </Alert>
      )}

      <form onSubmit={submit} className="mt-6 space-y-5">
        <div>
          <label htmlFor="signin-email" className="label">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} aria-hidden="true" />
            <input
              id="signin-email"
              className="input pl-12"
              type="email"
              autoComplete="email"
              placeholder="you@university.edu"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
        </div>
        <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        <button type="submit" className="btn-primary w-full text-lg" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign In'} <ArrowRight aria-hidden="true" />
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Forgot your password?{' '}
        <Link to="/contact" className="link">
          Contact the team
        </Link>
      </p>

      <div className="my-6 h-px bg-slate-200" />
      <p className="text-center text-slate-700">
        New to CampusAI?{' '}
        <Link to="/signup" state={from ? { from } : undefined} className="link">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
