import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { emailError, normalizeEmail } from '../lib/email';
import { usePageTitle } from '../lib/usePageTitle';
import type { AuthNoticeData } from '../lib/authErrors';
import { AuthShell } from '../components/AuthShell';
import { AuthNotice } from '../components/AuthNotice';
import { Button } from '../components/Button';
import { iconFieldClass, labelClass } from '../components/FormStyles';

interface ConfirmLocationState {
  email?: string;
  authNotice?: AuthNoticeData;
}

const RESEND_COOLDOWN_SECONDS = 30;

export function ConfirmEmail() {
  usePageTitle('Confirm email');
  const location = useLocation();
  const routeState = (location.state as ConfirmLocationState | null) ?? null;
  const { resendConfirmation } = useAuth();
  const [email, setEmail] = useState(routeState?.email ?? '');
  const [notice, setNotice] = useState<AuthNoticeData | null>(routeState?.authNotice ?? null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice(null);

    const clean = normalizeEmail(email);
    const problem = emailError(clean);
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    try {
      await resendConfirmation(clean);
      setNotice({
        tone: 'success',
        message: `If an account exists for ${clean} and is awaiting confirmation, a new confirmation link is on its way. Check your inbox and spam folder.`,
      });
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (resendError) {
      setError(
        resendError instanceof Error
          ? resendError.message
          : 'We could not resend the confirmation email. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <p className="eyebrow text-on-surface-variant ">Email confirmation</p>
      <h1 className="mt-3 font-display text-display-lg font-normal text-on-surface max-lg:mt-2 max-lg:text-headline-md max-lg:leading-snug ">
        Check your <span className="italic">inbox.</span>
      </h1>
      <p className="mt-4 max-w-sm text-body-md leading-relaxed text-on-surface-variant max-lg:mt-2">
        Confirm your email address to activate your account. Open the link in the email, then sign
        in with your password.
      </p>

      {notice ? <AuthNotice className="mt-6" notice={notice} /> : null}

      <form className="mt-6" onSubmit={handleSubmit}>
        <div>
          <label className={labelClass} htmlFor="confirm-email">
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
              id="confirm-email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@email.com"
              required
              type="email"
              value={email}
            />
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

        <Button className="mt-5 w-full" disabled={busy || cooldown > 0} size="lg" type="submit">
          {busy
            ? 'Sending…'
            : cooldown > 0
              ? `Resend in ${cooldown}s`
              : 'Resend confirmation email'}
          <ArrowRight className="size-4" strokeWidth={1.8} />
        </Button>
      </form>

      <p className="mt-6 text-center text-body-md text-on-surface-variant ">
        Already confirmed?{' '}
        <Link
          className="font-bold text-primary underline decoration-primary/30 underline-offset-4 transition hover:decoration-primary "
          to="/login"
        >
          Sign in
        </Link>
      </p>

      <p className="mt-2 text-center text-body-md text-on-surface-variant ">
        Need a different account?{' '}
        <Link
          className="font-bold text-primary underline decoration-primary/30 underline-offset-4 transition hover:decoration-primary "
          to="/signup"
        >
          Create one
        </Link>
      </p>
    </AuthShell>
  );
}
