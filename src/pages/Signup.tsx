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
import { getPasswordStrength, newPasswordError, PASSWORD_HINT, PASSWORD_MIN_LENGTH } from '../lib/password';
import { emailError, normalizeEmail } from '../lib/email';
import { normalizePhone, PHONE_HINT, phoneError } from '../lib/phone';
import { AuthShell } from '../components/AuthShell';
import { Button } from '../components/Button';
import { PasswordRequirements } from '../components/PasswordRequirements';
import { iconFieldClass, labelClass } from '../components/FormStyles';

const INTENT_ICONS = {
  home: Home,
  investment: TrendingUp,
  farm: Sprout,
  browsing: Compass,
} as const;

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
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;
  const nextPath = from?.startsWith('/') && !from.startsWith('//') ? from : '/account';
  const strength = getPasswordStrength(password, { email, name });

  if (user) return <Navigate replace to={nextPath} />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const cleanEmail = normalizeEmail(email);
    const emailProblem = emailError(cleanEmail);
    if (emailProblem) {
      setError(emailProblem);
      return;
    }
    const phoneProblem = phoneError(phone);
    if (phoneProblem) {
      setError(phoneProblem);
      return;
    }
    const passwordProblem = newPasswordError(password, { email: cleanEmail, name });
    if (passwordProblem) {
      setError(passwordProblem);
      return;
    }
    setBusy(true);
    try {
      const result = await signUp({
        name,
        email: cleanEmail,
        phone: normalizePhone(phone) ?? phone,
        password,
        intent,
      });
      if (result.status === 'confirmation-required') {
        navigate('/confirm-email', {
          replace: true,
          state: {
            email: result.email,
            authNotice: {
              tone: 'success',
              message: `Account created. We sent a confirmation link to ${result.email}. Open it to activate your account, then sign in.`,
            },
          },
        });
        return;
      }
      const firstName = result.profile.name.split(' ')[0];
      showToast(`Welcome to KSN, ${firstName}. Your account is ready.`);
      navigate(nextPath, { replace: true });
    } catch (signUpError) {
      setError(signUpError instanceof Error ? signUpError.message : 'Unable to create your account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <nav
        aria-label="Account access"
        className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-surface-container p-1 lg:hidden"
      >
        <span
          aria-current="page"
          className="grid h-10 place-items-center rounded-[10px] border border-outline-variant bg-surface text-label-lg font-semibold text-primary"
        >
          Sign up
        </span>
        <Link
          className="grid h-10 place-items-center rounded-[10px] text-label-lg font-semibold text-on-surface-variant transition-colors duration-tap ease-stitch hover:text-on-surface"
          state={{ from: nextPath }}
          to="/login"
        >
          Log in
        </Link>
      </nav>
      <p className="eyebrow text-on-surface-variant ">Create your account</p>
      <h1 className="mt-3 font-display text-display-lg font-normal text-on-surface max-lg:mt-2 max-lg:text-headline-md max-lg:leading-snug ">
        Begin your <span className="italic">land story.</span>
      </h1>
      <p className="mt-4 max-w-sm text-body-md leading-relaxed text-on-surface-variant max-lg:mt-2">
        Save the parcels that catch your eye and plan private walks with people who know the
        ground.
      </p>

      <form className="mt-7 max-lg:mt-5" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="signup-name">
              Full name
            </label>
            <div className="relative">
              <UserRound
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-on-surface-variant "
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
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-on-surface-variant "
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
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-on-surface-variant "
                strokeWidth={1.8}
              />
              <input
                autoComplete="tel"
                className={iconFieldClass}
                id="signup-phone"
                inputMode="tel"
                onChange={(event) => setPhone(event.target.value)}
                placeholder={PHONE_HINT}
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
                className="pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-on-surface-variant "
                strokeWidth={1.8}
              />
              <input
                autoComplete="new-password"
                className={`${iconFieldClass} !pr-12`}
                id="signup-password"
                minLength={PASSWORD_MIN_LENGTH}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={PASSWORD_HINT}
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

        <PasswordRequirements email={email} name={name} value={password} />

        <div className="mt-3 flex items-center gap-2.5" aria-live="polite">
          <div className="flex flex-1 gap-1">
            {[1, 2, 3, 4].map((step) => (
              <span
                className={cn(
 'h-1 flex-1 rounded-full transition-colors',
                  strength.score >= step ? strength.color : 'bg-surface-container ',
                )}
                key={step}
              />
            ))}
          </div>
          <span className="w-[145px] text-right text-label-sm font-semibold text-on-surface-variant ">
            {strength.label}
          </span>
        </div>

        <fieldset className="mt-7">
          <legend className="text-label-md font-bold uppercase  text-on-surface-variant ">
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
 'group rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ',
                    active
                      ? 'border-primary bg-primary-container text-primary '
                      : 'border-outline-variant bg-surface-low text-on-surface hover:border-primary/30 ',
                  )}
                  key={option.value}
                  onClick={() => setIntent(option.value)}
                  type="button"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="size-3.5 shrink-0" strokeWidth={1.8} />
                    <span className="text-body-md font-bold">{option.label}</span>
                  </span>
                  <span className="mt-1 block text-label-sm leading-relaxed text-on-surface-variant ">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="mt-6 flex items-start gap-2.5 rounded-xl bg-surface-container/70 p-3 text-label-md leading-relaxed text-on-surface-variant ">
          <input
            className="mt-0.5 size-4 shrink-0 rounded border-outline-variant accent-primary "
            required
            type="checkbox"
          />
          <span>
            I understand my account details are stored so I can sign in, save lots, book visits, and
            message advisors on KSN.
          </span>
        </label>

        {error ? (
          <p
            className="mt-4 rounded-xl border border-outline-variant bg-error-container px-3.5 py-2.5 text-label-md font-semibold text-on-error-container"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <Button className="mt-5 w-full" disabled={busy} size="lg" type="submit">
          {busy ? 'Creating account…' : 'Create account'}
          <ArrowRight className="size-4" strokeWidth={1.8} />
        </Button>
      </form>

      <p className="mt-6 text-center text-body-md text-on-surface-variant ">
        Already have an account?{' '}
        <Link
          className="font-bold text-primary underline decoration-primary/30 underline-offset-4 transition hover:decoration-primary "
          state={{ from: nextPath }}
          to="/login"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
