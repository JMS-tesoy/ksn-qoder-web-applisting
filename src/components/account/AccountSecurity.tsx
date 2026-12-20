import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  LockKeyhole,
  LogOut,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { isProtectedDemoEmail } from '../../lib/demoAccounts';
import { newPasswordError, PASSWORD_HINT, PASSWORD_MIN_LENGTH } from '../../lib/password';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../Button';
import { PasswordRequirements } from '../PasswordRequirements';
import { fieldClass, iconFieldClass, labelClass } from '../FormStyles';
import { Modal } from '../Modal';

export function AccountSecurity() {
  const navigate = useNavigate();
  const { user, signOut, deleteAccount, changePassword } = useAuth();
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [otherSessionActive, setOtherSessionActive] = useState(true);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const isDemoAccount = isProtectedDemoEmail(user?.email);

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (isDemoAccount) {
      setError('Demo account passwords are fixed so everyone can keep exploring.');
      return;
    }
    const problem = newPasswordError(nextPassword, { email: user?.email, name: user?.name });
    if (problem) {
      setError(problem);
      return;
    }
    if (nextPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    if (nextPassword === currentPassword) {
      setError('Choose a password different from your current one.');
      return;
    }

    setBusy(true);
    try {
      await changePassword(currentPassword, nextPassword);
      setCurrentPassword('');
      setNextPassword('');
      setConfirmPassword('');
      showToast('Password updated. Your other sessions have been signed out.');
    } catch (changeError) {
      setError(
        changeError instanceof Error
          ? changeError.message
          : 'We could not update your password. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      showToast('Signed out.');
      navigate('/');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to sign out.', 'info');
    }
  };

  const closeDeleteDialog = () => {
    if (deleting) return;
    setConfirmDeleteOpen(false);
    setDeleteError('');
  };

  const handleDeleteAccount = async () => {
    setDeleteError('');
    setDeleting(true);
    try {
      await deleteAccount();
      setConfirmDeleteOpen(false);
      showToast('Your account has been deleted.');
      navigate('/');
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'Unable to delete your account. Please try again.',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.42fr)_minmax(300px,0.58fr)]">
      <div className="space-y-5">
        <section className="surface overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant px-5 py-4 ">
            <div>
              <p className="eyebrow text-on-surface-variant ">Password & access</p>
              <h2 className="mt-1.5 font-display text-headline-md leading-none  text-on-surface ">
                Change your password
              </h2>
            </div>
            <button
              className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant px-2.5 py-1 text-label-sm font-bold text-on-surface-variant transition hover:border-primary/30 hover:text-primary "
              onClick={() => setShowPasswords((visible) => !visible)}
              type="button"
            >
              {showPasswords ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
              {showPasswords ? 'Hide' : 'Show'}
            </button>
          </div>

          <form className="p-5" onSubmit={handlePasswordSubmit}>
            {isDemoAccount ? (
              <p className="mb-4 rounded-xl bg-surface-container px-3.5 py-2.5 text-label-md leading-relaxed text-on-surface-variant ">
                Demo account passwords are fixed so the shared demo login keeps working. Create
                your own account to test password changes.
              </p>
            ) : null}
            <div className="space-y-4">
              <div>
                <label className={labelClass} htmlFor="current-password">
                  Current password
                </label>
                <div className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-on-surface-variant "
                    strokeWidth={1.8}
                  />
                  <input
                    autoComplete="current-password"
                    className={iconFieldClass}
                    disabled={isDemoAccount || busy}
                    id="current-password"
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    placeholder="Enter your current password"
                    required
                    type={showPasswords ? 'text' : 'password'}
                    value={currentPassword}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="new-password">
                    New password
                  </label>
                  <input
                    autoComplete="new-password"
                    className={fieldClass}
                    disabled={isDemoAccount || busy}
                    id="new-password"
                    minLength={PASSWORD_MIN_LENGTH}
                    onChange={(event) => setNextPassword(event.target.value)}
                    placeholder={PASSWORD_HINT}
                    required
                    type={showPasswords ? 'text' : 'password'}
                    value={nextPassword}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="confirm-password">
                    Confirm password
                  </label>
                  <input
                    autoComplete="new-password"
                    className={fieldClass}
                    disabled={isDemoAccount || busy}
                    id="confirm-password"
                    minLength={PASSWORD_MIN_LENGTH}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Repeat new password"
                    required
                    type={showPasswords ? 'text' : 'password'}
                    value={confirmPassword}
                  />
                </div>
              </div>

              <PasswordRequirements
                email={user?.email}
                name={user?.name}
                value={nextPassword}
              />
            </div>

            {error && (
              <p className="mt-3 rounded-xl bg-secondary-container px-3 py-2 text-label-md font-semibold text-tertiary ">
                {error}
              </p>
            )}

            <div className="mt-4 flex flex-col-reverse gap-2.5 border-t border-outline-variant pt-4  sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-1.5 text-label-sm text-on-surface-variant ">
                <ShieldCheck className="size-3" strokeWidth={1.8} />
                Changing your password signs out your other sessions.
              </p>
              <Button disabled={isDemoAccount || busy} size="sm" type="submit">
                {busy ? 'Updating…' : 'Update password'}
                <Check className="size-3.5" strokeWidth={2.2} />
              </Button>
            </div>
          </form>
        </section>

        <section className="surface overflow-hidden rounded-2xl">
          <div className="border-b border-outline-variant px-5 py-4 ">
            <p className="eyebrow text-on-surface-variant ">Where you&apos;re signed in</p>
            <h2 className="mt-1.5 font-display text-headline-md leading-none  text-on-surface ">
              Active sessions
            </h2>
          </div>

          <div className="divide-y divide-outline-variant ">
            <div className="flex items-center gap-3 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-container text-primary ">
                <Laptop className="size-4" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-body-md font-bold text-on-surface ">
                  Chrome on Windows
                </p>
                <p className="mt-0.5 text-label-sm text-on-surface-variant ">
                  Bacolod, Philippines · This session
                </p>
              </div>
              <span className="flex items-center gap-1 text-label-sm font-bold text-primary ">
                <span className="size-1.5 rounded-full bg-primary " />
                Active
              </span>
            </div>

            {otherSessionActive && (
              <div className="flex items-center gap-3 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-container text-on-surface-variant ">
                  <Smartphone className="size-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-body-md font-bold text-on-surface ">Safari on iPhone</p>
                  <p className="mt-0.5 text-label-sm text-on-surface-variant ">
                    Manila, Philippines · 2 days ago
                  </p>
                </div>
                <button
                  className="shrink-0 text-label-sm font-bold text-on-surface-variant underline decoration-outline/40 underline-offset-2 transition hover:text-tertiary "
                  onClick={() => {
                    setOtherSessionActive(false);
                    showToast('Other session signed out. This is a UI demo.');
                  }}
                  type="button"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>

          <p className="border-t border-outline-variant px-5 py-3 text-label-sm leading-relaxed text-on-surface-variant ">
            Session controls are visual only. No device data is collected.
          </p>
        </section>

        <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface">
          <div className="border-b border-outline-variant px-5 py-4 ">
            <p className="eyebrow text-on-surface-variant ">Danger zone</p>
            <h2 className="mt-1.5 font-display text-headline-md leading-none  text-on-surface ">
              Delete account
            </h2>
          </div>
          <div className="p-5">
            <p className="text-label-md leading-relaxed text-on-surface-variant ">
              Permanently delete your KSN account along with your profile, saved lots, visits,
              inquiries, messages, and notifications. This cannot be undone.
            </p>
            {isDemoAccount ? (
              <p className="mt-4 rounded-xl bg-surface-container px-3.5 py-2.5 text-label-md leading-relaxed text-on-surface-variant ">
                Demo accounts cannot be deleted so the prototype stays available for everyone.
              </p>
            ) : (
              <button
                className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-outline-variant bg-error-container px-4 text-label-md font-semibold text-on-error-container transition hover:border-error/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                onClick={() => {
                  setDeleteError('');
                  setConfirmDeleteOpen(true);
                }}
                type="button"
              >
                <Trash2 className="size-3.5" strokeWidth={1.9} />
                Delete account
              </button>
            )}
          </div>
        </section>
      </div>

      <aside className="space-y-5">
        <section className="relative overflow-hidden rounded-2xl bg-deep p-5 text-white ">
          <div className="relative">
            <span className="grid size-10 place-items-center rounded-full bg-surface-low/[0.07] text-warm-sand">
              <KeyRound className="size-4" strokeWidth={1.8} />
            </span>
            <p className="mt-4 font-display text-headline-md ">
              Finished for <span className="italic text-warm-sand">now?</span>
            </p>
            <p className="mt-3 text-body-md leading-relaxed text-white/60">
              Signing out ends this browser session. Your saved lots, visits, and messages stay in
              your account.
            </p>
            <button
              className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-surface-container text-body-md font-bold text-primary transition hover:bg-warm-sand hover:text-deep"
              onClick={handleSignOut}
              type="button"
            >
              <LogOut className="size-3.5" strokeWidth={2} />
              Sign out
            </button>
          </div>
        </section>

        <section className="surface rounded-2xl p-5">
          <p className="eyebrow flex items-center gap-2 text-on-surface-variant ">
            <ShieldCheck className="size-3" strokeWidth={2} />
            Account security
          </p>
          <p className="mt-2.5 text-label-md leading-relaxed text-on-surface-variant ">
            Sign-in, profile details, saved lots, visits, and messages are stored securely through
            Supabase Auth and Postgres. Password changes require your current password. Two-factor
            settings are not enabled yet.
          </p>
        </section>
      </aside>

      <Modal
        className="sm:max-w-md"
        label="Delete account"
        onClose={closeDeleteDialog}
        open={confirmDeleteOpen}
      >
        <div className="p-6 sm:p-7">
          <span className="grid size-10 place-items-center rounded-full bg-error-container text-on-error-container ">
            <Trash2 className="size-4" strokeWidth={1.8} />
          </span>
          <h2 className="mt-4 font-display text-headline-md text-on-surface ">
            Delete your account?
          </h2>
          <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant ">
            This permanently removes your account and all data tied to it, including saved lots,
            visits, inquiries, messages, and notifications. You will be signed out immediately and
            cannot sign back in with this email.
          </p>
          {deleteError ? (
            <p
              className="mt-4 rounded-xl border border-outline-variant bg-error-container px-3.5 py-2.5 text-label-md font-semibold text-on-error-container"
              role="alert"
            >
              {deleteError}
            </p>
          ) : null}
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button disabled={deleting} onClick={closeDeleteDialog} size="sm" variant="outline">
              Cancel
            </Button>
            <button
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-error px-4 text-label-md font-semibold text-on-error transition hover:bg-error/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:opacity-50"
              disabled={deleting}
              onClick={handleDeleteAccount}
              type="button"
            >
              <Trash2 className="size-3.5" strokeWidth={1.9} />
              {deleting ? 'Deleting account…' : 'Delete account'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
