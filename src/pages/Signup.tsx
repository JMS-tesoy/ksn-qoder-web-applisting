import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Home,
  LockKeyhole,
  Mail,
  Phone,
  Sprout,
  TrendingUp,
  UserRound,
} from 'lucide-react';
import type { AccountIntent } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { INTENT_OPTIONS } from '../lib/account';
import { cn } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { AuthShell } from '../components/AuthShell';
import { Button } from '../components/Button';
import { iconFieldClass, labelClass } from '../components/FormStyles';

const INTENT_ICONS = {
  home: Home,
  investment: TrendingUp,
  farm: Sprout,
  browsing: Compass,
} as const;

function getPasswordStrength(value: string) {
  if (!value) return { score: 0, label: 'Use 8 or more characters', color: 'bg-ink/10 dark:bg-white/10' };

  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  if (score <= 1) return { score, label: 'A little more length', color: 'bg-clay' };
  if (score === 2) return { score, label: 'Fair — add a number or symbol', color: 'bg-sun' };
  if (score === 3) return { score, label: 'Good password', color: 'bg-forest-300' };
  return { score, label: 'Strong password', color: 'bg-forest' };
}

export function Signup() {
  usePageTitle('Create account');
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signUp } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [intent, setIntent] = useState<AccountIntent>('home');

  const from = (location.state as { from?: string } | null)?.from;
  const nextPath = from?.startsWith('/') ? from : '/account';
  const strength = getPasswordStrength(password);

  if (user) return <Navigate replace to={nextPath} />;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const profile = signUp({ name, email, phone, intent });
    const firstName = profile.name.split(' ')[0];
    showToast(`Welcome to KSN, ${firstName}. Your account is ready for this session.`);
    navigate(nextPath, { replace: true });
  };

  return (
    <AuthShell>
      <p className="eyebrow text-moss dark:text-sage">Create your account</p>
      <h1 className="mt-3 font-display text-[clamp(2.45rem,4.7vw,3.35rem)] font-normal leading-[0.96] tracking-[-0.05em] text-ink dark:text-canvas">
        Begin your <span className="italic">land story.</span>
      </h1>
      <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-ink/50 dark:text-canvas/45">
        Save the parcels that catch your eye and plan private walks with people who know the
        ground.
      </p>

      <form className="mt-7" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="signup-name">
              Full name
            </label>
            <div className="relative">
              <UserRound
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-ink/30 dark:text-canvas/25"
                strokeWidth={1.8}
              />
              <input
                autoComplete="name"
                className={iconFieldClass}
                id="signup-name"
                onChange={(event) => setName(event.target.value)}
                placeholder="Maria Santos"
                required
                type="text"
                value={name}
              />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="signup-email">
              Email address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-ink/30 dark:text-canvas/25"
                strokeWidth={1.8}
              />
              <input
                autoComplete="email"
                className={iconFieldClass}
                id="signup-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@email.com"
                required
                type="email"
                value={email}
              />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="signup-phone">
              Mobile number
            </label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-ink/30 dark:text-canvas/25"
                strokeWidth={1.8}
              />
              <input
                autoComplete="tel"
                className={iconFieldClass}
                id="signup-phone"
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+63 917 000 0000"
                required
                type="tel"
                value={phone}
              />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="signup-password">
              Password
            </label>
            <div className="relative">
              <LockKeyhole
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-ink/30 dark:text-canvas/25"
                strokeWidth={1.8}
              />
              <input
                autoComplete="new-password"
                className={`${iconFieldClass} !pr-12`}
                id="signup-password"
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="8+ characters"
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink/35 transition hover:bg-ink/[0.04] hover:text-ink dark:text-canvas/30 dark:hover:bg-white/[0.05] dark:hover:text-canvas"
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

        <div className="mt-3 flex items-center gap-2.5" aria-live="polite">
          <div className="flex flex-1 gap-1">
            {[1, 2, 3, 4].map((step) => (
              <span
                className={cn(
                  'h-1 flex-1 rounded-full transition-colors',
                  strength.score >= step ? strength.color : 'bg-ink/[0.07] dark:bg-white/[0.08]',
                )}
                key={step}
              />
            ))}
          </div>
          <span className="w-[145px] text-right text-[8.5px] font-semibold text-ink/35 dark:text-canvas/30">
            {strength.label}
          </span>
        </div>

        <fieldset className="mt-7">
          <legend className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink/55 dark:text-canvas/45">
            What brings you to KSN?
          </legend>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {INTENT_OPTIONS.map((option) => {
              const Icon = INTENT_ICONS[option.value];
              const active = intent === option.value;

              return (
                <button
                  aria-pressed={active}
                  className={cn(
                    'group rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
                    active
                      ? 'border-forest bg-forest/[0.055] text-forest dark:border-sun/45 dark:bg-sun/[0.07] dark:text-sun'
                      : 'border-ink/10 bg-white text-ink hover:border-forest/25 dark:border-white/10 dark:bg-white/[0.025] dark:text-canvas dark:hover:border-sun/25',
                  )}
                  key={option.value}
                  onClick={() => setIntent(option.value)}
                  type="button"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="size-3.5 shrink-0" strokeWidth={1.8} />
                    <span className="text-[11px] font-bold">{option.label}</span>
                  </span>
                  <span className="mt-1 block text-[9px] leading-relaxed text-ink/40 dark:text-canvas/35">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="mt-6 flex items-start gap-2.5 rounded-xl bg-canvas/70 p-3 text-[10.5px] leading-relaxed text-ink/45 dark:bg-white/[0.025] dark:text-canvas/40">
          <input
            className="mt-0.5 size-4 shrink-0 rounded border-ink/20 accent-forest dark:border-white/20 dark:accent-sun"
            required
            type="checkbox"
          />
          <span>
            I understand this is a session-only prototype. No account information is stored or sent
            anywhere.
          </span>
        </label>

        <Button className="mt-5 w-full" size="lg" type="submit">
          Create account
          <ArrowRight className="size-4" strokeWidth={1.8} />
        </Button>
      </form>

      <p className="mt-6 text-center text-[12px] text-ink/45 dark:text-canvas/40">
        Already have an account?{' '}
        <Link
          className="font-bold text-forest underline decoration-forest/20 underline-offset-4 transition hover:decoration-forest dark:text-sun dark:decoration-sun/25 dark:hover:decoration-sun"
          state={{ from: nextPath }}
          to="/login"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
