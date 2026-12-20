import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../lib/usePageTitle';
import { buttonStyles } from './Button';
import { TopographicLines } from './TopographicLines';

function AdminAccessDenied({ name }: { name: string }) {
  usePageTitle('Admin access');

  return (
    <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
      <section
        aria-labelledby="admin-access-title"
        className="relative mx-auto mt-6 max-w-2xl overflow-hidden rounded-3xl border border-outline-variant bg-surface-low px-6 py-12 text-center sm:px-12 sm:py-16"
      >
        <TopographicLines className="absolute -right-48 -top-52 h-[520px] w-[520px] text-primary/[0.045]" />
        <div className="relative mx-auto flex max-w-md flex-col items-center">
          <span className="grid size-14 place-items-center rounded-full border border-error/20 bg-error-container text-on-error-container">
            <ShieldAlert className="size-6" strokeWidth={1.7} />
          </span>
          <p className="eyebrow mt-5 text-on-surface-variant">Administrators only</p>
          <h1
            className="mt-3 text-balance font-display text-headline-lg text-on-surface"
            id="admin-access-title"
          >
            You don&apos;t have access to this page.
          </h1>
          <p className="mt-3 max-w-sm text-body-md leading-relaxed text-on-surface-variant">
            Signed in as <span className="font-semibold text-on-surface">{name}</span>. Agent
            application review is limited to KSN administrators.
          </p>
          <Link className={buttonStyles('primary', 'lg', 'mt-7 w-full sm:w-auto')} to="/account">
            Back to your account
            <ArrowRight className="size-4" strokeWidth={1.8} />
          </Link>
        </div>
      </section>
    </div>
  );
}

export function AdminRouteGate() {
  const { user, isAdmin } = useAuth();
  const { pathname } = useLocation();

  if (!user) return <Navigate replace state={{ from: pathname }} to="/login" />;
  if (!isAdmin) return <AdminAccessDenied name={user.name} />;
  return <Outlet />;
}
