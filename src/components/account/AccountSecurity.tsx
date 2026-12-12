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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../Button';
import { fieldClass, iconFieldClass, labelClass } from '../FormStyles';

export function AccountSecurity() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');
  const [otherSessionActive, setOtherSessionActive] = useState(true);

  const handlePasswordSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (nextPassword.length < 8) {
      setError('Use at least 8 characters for the new password.');
      return;
    }
    if (nextPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }

    setCurrentPassword('');
    setNextPassword('');
    setConfirmPassword('');
    showToast('Password updated for this UI session. Nothing was stored.');
  };

  const handleSignOut = () => {
    signOut();
    showToast('Signed out. Your shortlist and visits remain in this session.');
    navigate('/');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.42fr)_minmax(300px,0.58fr)]">
      <div className="space-y-5">
        <section className="surface overflow-hidden rounded-[1.6rem]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/[0.06] px-5 py-4 dark:border-white/[0.06]">
            <div>
              <p className="eyebrow text-moss dark:text-sage">Password & access</p>
              <h2 className="mt-1.5 font-display text-[1.55rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
                Change your password
              </h2>
            </div>
            <button
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 px-2.5 py-1 text-[9px] font-bold text-ink/45 transition hover:border-forest/25 hover:text-forest dark:border-white/10 dark:text-canvas/35 dark:hover:border-sun/25 dark:hover:text-sun"
              onClick={() => setShowPasswords((visible) => !visible)}
              type="button"
            >
              {showPasswords ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
              {showPasswords ? 'Hide' : 'Show'}
            </button>
          </div>

          <form className="p-5" onSubmit={handlePasswordSubmit}>
            <div className="space-y-4">
              <div>
                <label className={labelClass} htmlFor="current-password">
                  Current password
                </label>
                <div className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-ink/30 dark:text-canvas/25"
                    strokeWidth={1.8}
                  />
                  <input
                    autoComplete="current-password"
                    className={iconFieldClass}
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
                    id="new-password"
                    minLength={8}
                    onChange={(event) => setNextPassword(event.target.value)}
                    placeholder="8+ characters"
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
                    id="confirm-password"
                    minLength={8}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Repeat new password"
                    required
                    type={showPasswords ? 'text' : 'password'}
                    value={confirmPassword}
                  />
                </div>
              </div>
            </div>

            {error && (
              <p className="mt-3 rounded-xl bg-clay/[0.07] px-3 py-2 text-[10px] font-semibold text-clay dark:bg-clay/10 dark:text-[#E7A88D]">
                {error}
              </p>
            )}

            <div className="mt-4 flex flex-col-reverse gap-2.5 border-t border-ink/[0.06] pt-4 dark:border-white/[0.06] sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-1.5 text-[9px] text-ink/30 dark:text-canvas/25">
                <ShieldCheck className="size-3" strokeWidth={1.8} />
                No credentials are stored in this prototype.
              </p>
              <Button size="sm" type="submit">
                Update password
                <Check className="size-3.5" strokeWidth={2.2} />
              </Button>
            </div>
          </form>
        </section>

        <section className="surface overflow-hidden rounded-[1.6rem]">
          <div className="border-b border-ink/[0.06] px-5 py-4 dark:border-white/[0.06]">
            <p className="eyebrow text-moss dark:text-sage">Where you&apos;re signed in</p>
            <h2 className="mt-1.5 font-display text-[1.55rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
              Active sessions
            </h2>
          </div>

          <div className="divide-y divide-ink/[0.06] dark:divide-white/[0.06]">
            <div className="flex items-center gap-3 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-forest/[0.06] text-forest dark:bg-sun/10 dark:text-sun">
                <Laptop className="size-4" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-ink dark:text-canvas">
                  Chrome on Windows
                </p>
                <p className="mt-0.5 text-[9px] text-ink/35 dark:text-canvas/30">
                  Bacolod, Philippines · This session
                </p>
              </div>
              <span className="flex items-center gap-1 text-[8.5px] font-bold text-forest dark:text-sun">
                <span className="size-1.5 rounded-full bg-forest dark:bg-sun" />
                Active
              </span>
            </div>

            {otherSessionActive && (
              <div className="flex items-center gap-3 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink/[0.04] text-ink/40 dark:bg-white/[0.05] dark:text-canvas/35">
                  <Smartphone className="size-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-ink dark:text-canvas">Safari on iPhone</p>
                  <p className="mt-0.5 text-[9px] text-ink/35 dark:text-canvas/30">
                    Manila, Philippines · 2 days ago
                  </p>
                </div>
                <button
                  className="shrink-0 text-[8.5px] font-bold text-ink/35 underline decoration-ink/15 underline-offset-2 transition hover:text-clay dark:text-canvas/30 dark:decoration-canvas/15 dark:hover:text-[#E7A88D]"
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

          <p className="border-t border-ink/[0.06] px-5 py-3 text-[9px] leading-relaxed text-ink/30 dark:border-white/[0.06] dark:text-canvas/25">
            Session controls are visual only. No device data is collected.
          </p>
        </section>
      </div>

      <aside className="space-y-5">
        <section className="relative overflow-hidden rounded-[1.6rem] bg-forest-950 p-5 text-canvas shadow-card">
          <div className="absolute -right-12 -top-12 size-40 rounded-full bg-sun/10 blur-3xl" />
          <div className="relative">
            <span className="grid size-10 place-items-center rounded-full bg-white/[0.07] text-sun">
              <KeyRound className="size-4" strokeWidth={1.8} />
            </span>
            <p className="mt-4 font-display text-[1.5rem] leading-[1.02] tracking-[-0.035em]">
              Finished for <span className="italic text-sage">now?</span>
            </p>
            <p className="mt-3 text-[11px] leading-relaxed text-canvas/50">
              Signing out closes your account view. Your shortlist and planned visits stay in this
              session.
            </p>
            <button
              className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-canvas text-[11px] font-bold text-forest transition hover:bg-sun hover:text-forest-950"
              onClick={handleSignOut}
              type="button"
            >
              <LogOut className="size-3.5" strokeWidth={2} />
              Sign out
            </button>
          </div>
        </section>

        <section className="surface rounded-[1.6rem] p-5">
          <p className="eyebrow flex items-center gap-2 text-moss dark:text-sage">
            <ShieldCheck className="size-3" strokeWidth={2} />
            Prototype security
          </p>
          <p className="mt-2.5 text-[10.5px] leading-relaxed text-ink/40 dark:text-canvas/35">
            This account area demonstrates the UI only. Passwords are not validated, hashed, or
            saved, and sessions are not created on a server.
          </p>
        </section>
      </aside>
    </div>
  );
}
