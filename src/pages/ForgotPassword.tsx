import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { emailError, normalizeEmail } from '../lib/email';
import { usePageTitle } from '../lib/usePageTitle';
import type { AuthNoticeData } from '../lib/authErrors';
import { AuthShell } from '../components/AuthShell';
import { AuthNotice } from '../components/AuthNotice';
import { Button } from '../components/Button';
import { iconFieldClass, labelClass } from '../components/FormStyles';

interface ForgotLocationState {
  authNotice?: AuthNoticeData;
}

export function ForgotPassword() {
  usePageTitle('Forgot password');
  const location = useLocation();
  const routeState = (location.state as ForgotLocationState | null) ?? null;
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState<AuthNoticeData | null>(routeState?.authNotice ?? null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice(null);
    setSent(false);

    const clean = normalizeEmail(email);
    const problem = emailError(clean);
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    try {
      await requestPasswordReset(clean);
      setSent(true);
      setNotice({
        tone: 'success',
        message: `If an account exists for ${clean}, a password reset link is on its way. Check your inbox and spam folder.`,
      });
    } catch (resetError) {
      setError(
        resetError instanceof Error
          ? resetError.message
          : 'We could not send the reset email. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <p className="eyebrow text-on-surface-variant ">Account recovery</p>
      <h1 className="mt-3 font-display text-display-lg font-normal text-on-surface max-lg:mt-2 max-lg:text-headline-md max-lg:leading-snug ">
        Forgot your <span className="italic">password?</span>
      </h1>
      <p className="mt-4 max-w-sm text-body-md leading-relaxed text-on-surface-variant max-lg:mt-2">
        Enter the email tied to your KSN account and we&apos;ll send a link to set a new password.
      </p>

      {notice ? <AuthNotice className="mt-6" notice={notice} /> : null}

      <form className="mt-6" onSubmit={handleSubmit}>
        <div>
          <label className={labelClass} htmlFor="forgot-email">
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
              id="forgot-email"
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

        <Button className="mt-5 w-full" disabled={busy} size="lg" type="submit">
          {busy ? 'Sending…' : sent ? 'Send reset link again' : 'Send reset link'}
          <ArrowRight className="size-4" strokeWidth={1.8} />
        </Button>
      </form>

      <p className="mt-6 text-center text-body-md text-on-surface-variant ">
        Remembered it?{' '}
        <Link
          className="font-bold text-primary underline decoration-primary/30 underline-offset-4 transition hover:decoration-primary "
          to="/login"
        >
          Back to sign in
        </Link>
      </p>

      <p className="mx-auto mt-5 flex w-fit max-w-full items-start justify-center gap-2 rounded-2xl border border-outline-variant bg-surface-low px-3.5 py-2.5 text-center text-label-md leading-relaxed text-on-surface-variant ">
        <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={1.8} />
        <span>For your security, we don&apos;t reveal whether an email is registered.</span>
      </p>
    </AuthShell>
  );
}
