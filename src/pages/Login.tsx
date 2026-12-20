import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import {
  AGENT_DEMO_EMAIL,
  AGENT_DEMO_PASSWORD,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  useAuth,
} from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../lib/usePageTitle';
import { AuthShell } from '../components/AuthShell';
import { Button, buttonStyles } from '../components/Button';
import { iconFieldClass, labelClass } from '../components/FormStyles';
import { UserAvatar } from '../components/UserAvatar';

function GoogleMark() {
  return (
    <svg aria-hidden="true" className="size-[17px]" viewBox="0 0 18 18">
      <path
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
        fill="#34A853"
      />
      <path
        d="M3.97 10.72A5.4 5.4 0 0 1 3.69 9c0-.6.1-1.18.28-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.05l3.01-2.33Z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.32 0 2.5.45 3.43 1.34l2.57-2.57C13.47.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
        fill="#EA4335"
      />
    </svg>
  );
}

const demoUseClass =
 "relative shrink-0 rounded-full border border-primary/30 bg-surface-low px-3 py-1.5 text-label-md font-bold text-primary transition after:absolute after:-inset-x-2 after:-inset-y-2 after:content-[''] hover:border-primary/35 hover:bg-primary hover:text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ";

export function Login() {
  usePageTitle('Sign in');
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signIn } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;
  const nextPath = from?.startsWith('/') ? from : '/account';
  const agentDestination =
    nextPath === '/agent' || nextPath.startsWith('/agent/') ? nextPath : '/agent';

  if (user) return <Navigate replace to={nextPath} />;

  const finishSignIn = async (
    emailAddress: string,
    passwordValue: string,
    message: string,
    destination = nextPath,
  ) => {
    setError('');
    setBusy(true);
    try {
      const profile = await signIn(emailAddress, passwordValue);
      showToast(message.replace('{name}', profile.name.split(' ')[0]));
      navigate(destination, { replace: true });
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void finishSignIn(email, password, 'Welcome back, {name}. You are signed in.');
  };

  return (
    <AuthShell>
      <p className="eyebrow text-on-surface-variant ">Welcome back</p>
      <h1 className="mt-3 font-display text-display-lg font-normal   text-on-surface ">
        Sign in to your <span className="italic">island.</span>
      </h1>
      <p className="mt-4 max-w-sm text-body-md leading-relaxed text-on-surface-variant ">
        Pick up your saved lots, visits, and conversations with your KSN advisor.
      </p>

      <button
        className={buttonStyles('outline', 'md', 'mt-7 w-full')}
        onClick={() =>
          showToast('Social sign-in is a UI demo. Use email or the demo account instead.', 'info')
        }
        type="button"
      >
        <GoogleMark />
        Continue with Google
      </button>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-surface-container " />
        <span className="text-label-sm font-bold uppercase  text-on-surface-variant ">
          or use email
        </span>
        <span className="h-px flex-1 bg-surface-container " />
      </div>

      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="login-email">
              Email address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-on-surface-variant "
                strokeWidth={1.8}
              />
              <input
                autoComplete="email"
                className={iconFieldClass}
                id="login-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@email.com"
                required
                type="email"
                value={email}
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label
                className="block text-label-md font-bold uppercase  text-on-surface-variant "
                htmlFor="login-password"
              >
                Password
              </label>
              <button
                className="-mx-1 -my-2 inline-flex items-center rounded-sm px-1 py-2 text-body-md font-semibold text-primary/80 transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary "
                onClick={() =>
                  showToast('Password reset emails are not enabled yet in this prototype. Use the demo accounts below.', 'info')
                }
                type="button"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <LockKeyhole
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-on-surface-variant "
                strokeWidth={1.8}
              />
              <input
                autoComplete="current-password"
                className={`${iconFieldClass} !pr-12`}
                id="login-password"
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary "
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? (
                  <EyeOff className="size-4" strokeWidth={1.8} />
                ) : (
                  <Eye className="size-4" strokeWidth={1.8} />
                )}
              </button>
            </div>
          </div>
        </div>

        {error ? (
          <p
            className="mt-4 rounded-xl border border-outline-variant bg-error-container px-3.5 py-2.5 text-label-md font-semibold text-on-error-container"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <Button className="mt-5 w-full" disabled={busy} size="lg" type="submit">
          {busy ? 'Signing in…' : 'Sign in'}
          <ArrowRight className="size-4" strokeWidth={1.8} />
        </Button>
      </form>

      <div className="mt-5 rounded-2xl border border-primary/12 bg-primary-container p-3.5 ">
        <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
          Demo accounts
        </p>
        <ul className="mt-1 divide-y divide-outline-variant ">
          <li className="flex min-h-[54px] items-center gap-3 py-1">
            <UserAvatar name="Maria Santos" size="sm" />
            <div className="min-w-0 flex-1">
              <p
                className="truncate text-body-md font-semibold text-on-surface "
                title={DEMO_EMAIL}
              >
                Maria Santos
              </p>
              <p className="truncate text-label-md text-on-surface-variant ">
                Buyer demo <span className="hidden sm:inline">· saved lots &amp; visits</span>
              </p>
            </div>
            <button
              aria-label="Use buyer demo"
              className={demoUseClass}
              disabled={busy}
              onClick={() =>
                void finishSignIn(
                  DEMO_EMAIL,
                  DEMO_PASSWORD,
                  'Buyer demo ready, {name}. Explore the buyer experience.',
                )
              }
              type="button"
            >
              Use
            </button>
          </li>
          <li className="flex min-h-[54px] items-center gap-3 py-1">
            <UserAvatar name="Maya Villanueva" size="sm" tone="clay" />
            <div className="min-w-0 flex-1">
              <p
                className="truncate text-body-md font-semibold text-on-surface "
                title={AGENT_DEMO_EMAIL}
              >
                Maya Villanueva
              </p>
              <p className="truncate text-label-md text-on-surface-variant ">
                Agent demo <span className="hidden sm:inline">· listings &amp; leads</span>
              </p>
            </div>
            <button
              aria-label="Use agent demo"
              className={demoUseClass}
              disabled={busy}
              onClick={() =>
                void finishSignIn(
                  AGENT_DEMO_EMAIL,
                  AGENT_DEMO_PASSWORD,
                  'Agent demo ready, {name}. You are now signed in as an advisor.',
                  agentDestination,
                )
              }
              type="button"
            >
              Use
            </button>
          </li>
        </ul>
      </div>

      <p className="mt-6 text-center text-body-md text-on-surface-variant ">
        New to KSN?{' '}
        <Link
          className="font-bold text-primary underline decoration-primary/30 underline-offset-4 transition hover:decoration-primary "
          state={{ from: nextPath }}
          to="/signup"
        >
          Create an account
        </Link>
      </p>

      <p className="mt-5 flex items-start justify-center gap-1.5 text-center text-body-md leading-relaxed text-on-surface-variant ">
        <LockKeyhole className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.8} />
        Accounts are stored securely in your KSN account. Verification stays a demo.
      </p>
    </AuthShell>
  );
}
