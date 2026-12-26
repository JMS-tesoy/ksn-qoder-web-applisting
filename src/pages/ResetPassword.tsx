import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../lib/usePageTitle';
import { hasRecoverySession } from '../lib/authFlow';
import { newPasswordError, PASSWORD_HINT, PASSWORD_MIN_LENGTH } from '../lib/password';
import { AuthShell } from '../components/AuthShell';
import { AuthNotice } from '../components/AuthNotice';
import { Button, buttonStyles } from '../components/Button';
import { PasswordRequirements } from '../components/PasswordRequirements';
import { iconFieldClass, labelClass } from '../components/FormStyles';

export function ResetPassword() {
  usePageTitle('Reset password');
  const navigate = useNavigate();
  const { user, updatePasswordAfterReset, cancelPasswordReset } = useAuth();
  const { showToast } = useToast();
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [finished, setFinished] = useState(false);

  const recoveryAllowed = Boolean(user) && hasRecoverySession();

  if (!finished && !recoveryAllowed) {
    return (
      <AuthShell>
        <p className="eyebrow text-on-surface-variant ">Password reset</p>
        <h1 className="mt-3 font-display text-display-lg font-normal text-on-surface max-lg:mt-2 max-lg:text-headline-md max-lg:leading-snug ">
          This reset link <span className="italic">can&apos;t be used.</span>
        </h1>
        <AuthNotice
          className="mt-5"
          notice={{
            tone: 'error',
            message:
              'This password reset link is invalid or has expired. Request a new link to continue.',
          }}
        />
        <div className="mt-6 flex flex-col gap-3">
          <Link className={buttonStyles('primary', 'md', 'w-full')} to="/forgot-password">
            Request a new link
            <ArrowRight className="size-4" strokeWidth={1.8} />
          </Link>
          <Link className={buttonStyles('outline', 'md', 'w-full')} to="/login">
            Back to sign in
          </Link>
        </div>
      </AuthShell>
    );
  }

  if (finished) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    const problem = newPasswordError(nextPassword, { email: user?.email });
    if (problem) {
      setError(problem);
      return;
    }
    if (nextPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      await updatePasswordAfterReset(nextPassword);
      setFinished(true);
      showToast('Password updated. Sign in with your new password.');
      navigate('/login', {
        replace: true,
        state: {
          authNotice: {
            tone: 'success',
            message: 'Your password has been updated. Sign in with your new password.',
          },
        },
      });
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'We could not update your password. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await cancelPasswordReset();
      navigate('/login', { replace: true });
    } finally {
      setCancelling(false);
    }
  };

  const disabled = busy || cancelling;

  return (
    <AuthShell>
      <p className="eyebrow text-on-surface-variant ">Password reset</p>
      <h1 className="mt-3 font-display text-display-lg font-normal text-on-surface max-lg:mt-2 max-lg:text-headline-md max-lg:leading-snug ">
        Choose a <span className="italic">new password.</span>
      </h1>
      <p className="mt-4 max-w-sm text-body-md leading-relaxed text-on-surface-variant max-lg:mt-2">
        Setting a new password for <span className="font-semibold text-on-surface">{user?.email}</span>
        . This signs you out everywhere so you can sign back in with the new password.
      </p>

      <form className="mt-6" onSubmit={handleSubmit}>
        <div className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="reset-password">
              New password
            </label>
            <div className="relative">
              <LockKeyhole
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-on-surface-variant "
                strokeWidth={1.8}
              />
              <input
                autoComplete="new-password"
                className={`${iconFieldClass} !pr-12`}
                disabled={disabled}
                id="reset-password"
                minLength={PASSWORD_MIN_LENGTH}
                onChange={(event) => setNextPassword(event.target.value)}
                placeholder={PASSWORD_HINT}
                required
                type={showPassword ? 'text' : 'password'}
                value={nextPassword}
              />
              <button
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary "
                disabled={disabled}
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

          <PasswordRequirements email={user?.email} value={nextPassword} />

          <div>
            <label className={labelClass} htmlFor="reset-confirm-password">
              Confirm new password
            </label>
            <input
              autoComplete="new-password"
              className={iconFieldClass}
              disabled={disabled}
              id="reset-confirm-password"
              minLength={PASSWORD_MIN_LENGTH}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repeat your new password"
              required
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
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

        <Button className="mt-5 w-full" disabled={disabled} size="lg" type="submit">
          {busy ? 'Updating password…' : 'Update password'}
          <ArrowRight className="size-4" strokeWidth={1.8} />
        </Button>
        <Button
          className="mt-3 w-full"
          disabled={disabled}
          onClick={() => void handleCancel()}
          size="md"
          type="button"
          variant="outline"
        >
          {cancelling ? 'Signing out…' : 'Cancel and sign out'}
        </Button>
      </form>
    </AuthShell>
  );
}
