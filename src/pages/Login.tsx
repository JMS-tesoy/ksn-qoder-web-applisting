import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../lib/usePageTitle';
import type { AuthNoticeData } from '../lib/authErrors';
import { emailError, normalizeEmail } from '../lib/email';
import { AuthShell } from '../components/AuthShell';
import { AuthNotice } from '../components/AuthNotice';
import { Button, buttonStyles } from '../components/Button';
import { iconFieldClass, labelClass } from '../components/FormStyles';

interface LoginLocationState {
  from?: string;
  authNotice?: AuthNoticeData;
}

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
  const routeState = location.state as LoginLocationState | null;
  const [notice, setNotice] = useState<AuthNoticeData | null>(routeState?.authNotice ?? null);

  const from = routeState?.from;
  const nextPath = from?.startsWith('/') && !from.startsWith('//') ? from : '/account';

  if (user) return <Navigate replace to={nextPath} />;

  const finishSignIn = async (emailAddress: string, passwordValue: string) => {
    setError('');
    setNotice(null);
    setBusy(true);
    try {
      const profile = await signIn(emailAddress, passwordValue);
      showToast(`Welcome back, ${profile.name.split(' ')[0]}. You are signed in.`);
      navigate(nextPath, { replace: true });
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanEmail = normalizeEmail(email);
    const problem = emailError(cleanEmail);
    if (problem) {
      setError(problem);
      setNotice(null);
      return;
    }
    void finishSignIn(cleanEmail, password);
  };

  return (
    <AuthShell>
      <nav
        aria-label="Account access"
        className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-surface-container p-1 lg:hidden"
      >
        <Link
          className="grid h-10 place-items-center rounded-[10px] text-label-lg font-semibold text-on-surface-variant transition-colors duration-tap ease-stitch hover:text-on-surface"
          state={{ from: nextPath }}
          to="/signup"
        >
          Sign up
        </Link>
        <span
          aria-current="page"
          className="grid h-10 place-items-center rounded-[10px] border border-outline-variant bg-surface text-label-lg font-semibold text-primary"
        >
          Log in
        </span>
      </nav>
      <p className="eyebrow text-on-surface-variant ">Welcome back</p>
      <h1 className="mt-3 font-display text-display-lg font-normal text-on-surface max-lg:mt-2 max-lg:text-headline-md max-lg:leading-snug ">
        Sign in to your <span className="italic">island.</span>
      </h1>
      <p className="mt-4 max-w-sm text-body-md leading-relaxed text-on-surface-variant max-lg:mt-2">
        Pick up your saved lots, visits, and conversations with your KSN advisor.
      </p>

      {notice ? <AuthNotice className="mt-5" notice={notice} /> : null}

      <button
        className={buttonStyles('outline', 'md', 'mt-7 w-full')}
        onClick={() =>
          showToast('Social sign-in is not available yet. Use email and password.', 'info')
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
                className="block text-label-md font-bold uppercase text-on-surface-variant max-lg:font-normal max-lg:normal-case"
                htmlFor="login-password"
              >
                Password
              </label>
              <Link
                className="-mx-1 -my-2 inline-flex items-center rounded-sm px-1 py-2 text-body-md font-semibold text-primary/80 transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary "
                to="/forgot-password"
              >
                Forgot password?
              </Link>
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
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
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
          <div
            className="mt-4 rounded-xl border border-outline-variant bg-error-container px-3.5 py-2.5 text-label-md font-semibold text-on-error-container"
            role="alert"
          >
            <p>{error}</p>
            {/confirm your email/i.test(error) ? (
              <Link
                className="mt-1 inline-flex underline decoration-current/40 underline-offset-2 transition hover:decoration-current"
                state={{ email }}
                to="/confirm-email"
              >
                Resend confirmation email
              </Link>
            ) : null}
          </div>
        ) : null}

        <Button className="mt-5 w-full" disabled={busy} size="lg" type="submit">
          {busy ? 'Signing in…' : 'Sign in'}
          <ArrowRight className="size-4" strokeWidth={1.8} />
        </Button>
      </form>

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

      <p className="mt-4 text-center text-label-md text-on-surface-variant ">
        Waiting on a confirmation email?{' '}
        <Link
          className="font-bold text-primary underline decoration-primary/30 underline-offset-4 transition hover:decoration-primary "
          state={{ email }}
          to="/confirm-email"
        >
          Resend it
        </Link>
      </p>

      <p className="mx-auto mt-5 flex w-fit max-w-full items-start justify-center gap-2 rounded-2xl border border-outline-variant bg-surface-low px-3.5 py-2.5 text-center text-label-md leading-relaxed text-on-surface-variant ">
        <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={1.8} />
        <span>Your saved lots, visits, and inquiries stay tied to your KSN account.</span>
      </p>
    </AuthShell>
  );
}
