import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock3, LockKeyhole, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../lib/usePageTitle';
import { buttonStyles } from './Button';
import { TopographicLines } from './TopographicLines';

const COPY = {
  none: {
    eyebrow: 'Agents only',
    title: 'This workspace is for KSN advisors.',
    description:
      'Apply to become a KSN advisor to manage parcels and reply to buyer inquiries. Every application is reviewed by an administrator before workspace access is activated.',
    primary: 'Apply to become an agent',
    primaryTo: '/become-agent',
    secondary: 'Back to your account',
    secondaryTo: '/account',
    icon: LockKeyhole,
  },
  pending: {
    eyebrow: 'Application under review',
    title: 'Your application is with the review team.',
    description:
      'Your advisor application is pending administrator review. This workspace unlocks as soon as your application is approved.',
    primary: 'View application status',
    primaryTo: '/become-agent',
    secondary: 'Back to your account',
    secondaryTo: '/account',
    icon: Clock3,
  },
  rejected: {
    eyebrow: 'Changes requested',
    title: 'Your application needs a few changes.',
    description:
      'Your advisor application was not approved yet. Open the review note, update your details, and reapply when you are ready.',
    primary: 'Review note and reapply',
    primaryTo: '/become-agent',
    secondary: 'Back to your account',
    secondaryTo: '/account',
    icon: ShieldAlert,
  },
  suspended: {
    eyebrow: 'Access suspended',
    title: 'Your agent access is paused.',
    description:
      'This workspace is unavailable while your advisor account is suspended. Review the reviewer note on your application or contact the KSN review team.',
    primary: 'View application status',
    primaryTo: '/become-agent',
    secondary: 'Back to your account',
    secondaryTo: '/account',
    icon: ShieldAlert,
  },
  revoked: {
    eyebrow: 'Access closed',
    title: 'This agent workspace is closed.',
    description:
      'Agent access for this account has been revoked. You can still use your buyer account to browse parcels, save lots, and plan visits.',
    primary: 'View application record',
    primaryTo: '/become-agent',
    secondary: 'Back to your account',
    secondaryTo: '/account',
    icon: ShieldAlert,
  },
} as const;

export function AgentAccessRequired() {
  usePageTitle('Agent access');
  const { user } = useAuth();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (!user) return null;

  const status =
    user.agentStatus && user.agentStatus !== 'active' && user.agentStatus in COPY
      ? (user.agentStatus as keyof typeof COPY)
      : 'none';
  const copy = COPY[status];
  const Icon = copy.icon;

  return (
    <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
      <section
        aria-labelledby="agent-access-title"
        className="relative mx-auto mt-6 max-w-2xl overflow-hidden rounded-3xl border border-outline-variant bg-surface-low max-lg:rounded-2xl max-lg:bg-surface px-6 py-12 text-center sm:px-12 sm:py-16"
      >
        <TopographicLines className="absolute -right-48 -top-52 h-[520px] w-[520px] text-primary/[0.045]" />
        <div className="relative mx-auto flex max-w-md flex-col items-center">
          <span className="grid size-14 place-items-center rounded-full border border-primary/10 bg-primary-container text-primary">
            <Icon className="size-6" strokeWidth={1.7} />
          </span>
          <p className="eyebrow mt-5 text-on-surface-variant">{copy.eyebrow}</p>
          <h1
            className="mt-3 text-balance font-display text-headline-lg text-on-surface outline-none sm:text-headline-lg"
            id="agent-access-title"
            ref={headingRef}
            tabIndex={-1}
          >
            {copy.title}
          </h1>
          <p className="mt-3 max-w-sm text-body-md leading-relaxed text-on-surface-variant">
            Signed in as <span className="font-semibold text-on-surface">{user.name}</span>.{' '}
            {copy.description}
          </p>
          <div className="mt-7 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
            <Link className={buttonStyles('primary', 'lg', 'w-full sm:w-auto')} to={copy.primaryTo}>
              {copy.primary}
              <ArrowRight className="size-4" strokeWidth={1.8} />
            </Link>
            <Link
              className={buttonStyles('outline', 'lg', 'w-full sm:w-auto')}
              to={copy.secondaryTo}
            >
              {copy.secondary}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
