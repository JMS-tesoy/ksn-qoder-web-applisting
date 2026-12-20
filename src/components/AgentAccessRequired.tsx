import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LockKeyhole } from 'lucide-react';
import { AGENT_DEMO_EMAIL, AGENT_DEMO_PASSWORD, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../lib/usePageTitle';
import { Button, buttonStyles } from './Button';
import { TopographicLines } from './TopographicLines';

export function AgentAccessRequired() {
  usePageTitle('Agent access');
  const { user, signIn, signOut } = useAuth();
  const { showToast } = useToast();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (!user) return null;

  const signOutIfNeeded = async () => {
    await signOut();
  };

  const openAgentDemo = async () => {
    try {
      await signOutIfNeeded();
      const profile = await signIn(AGENT_DEMO_EMAIL, AGENT_DEMO_PASSWORD);
      showToast(`Agent demo ready. You are now signed in as ${profile.name}.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to open the agent demo.', 'info');
    }
  };

  return (
    <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
      <section
        aria-labelledby="agent-access-title"
        className="relative mx-auto mt-6 max-w-2xl overflow-hidden rounded-3xl border border-outline-variant bg-surface-low px-6 py-12 text-center    sm:px-12 sm:py-16"
      >
        <TopographicLines className="absolute -right-48 -top-52 h-[520px] w-[520px] text-primary/[0.045] " />
        <div className="relative mx-auto flex max-w-md flex-col items-center">
          <span className="grid size-14 place-items-center rounded-full border border-primary/10 bg-primary-container text-primary ">
            <LockKeyhole className="size-6" strokeWidth={1.7} />
          </span>
          <p className="eyebrow mt-5 text-on-surface-variant ">Agents only</p>
          <h1
            className="mt-3 text-balance font-display text-headline-lg   text-on-surface outline-none  sm:text-headline-lg"
            id="agent-access-title"
            ref={headingRef}
            tabIndex={-1}
          >
            This workspace is for KSN advisors.
          </h1>
          <p className="mt-3 max-w-sm text-body-md leading-relaxed text-on-surface-variant ">
            You&apos;re signed in as {user.name} with a buyer account. Buyers explore parcels, plan
            visits, and message advisors. Listing and lead tools live on the agent side.
          </p>
          <div className="mt-7 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
            <Button className="w-full sm:w-auto" onClick={openAgentDemo} size="lg">
              Open the agent demo
              <ArrowRight className="size-4" strokeWidth={1.8} />
            </Button>
            <Link className={buttonStyles('outline', 'lg', 'w-full sm:w-auto')} to="/account">
              Back to your account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
